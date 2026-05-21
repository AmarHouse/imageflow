import express from 'express';
import path from 'path';
import sharp from 'sharp';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  
  // Accept port from command line args, env variable, or default to 3000
  const portIndex = process.argv.indexOf('--port');
  const PORT = portIndex !== -1 
    ? parseInt(process.argv[portIndex + 1]) || 3000 
    : parseInt(process.env.PORT || '3000');

  // Increase payload limit for processing full-resolution camera photos
  app.use(express.json({ limit: '60mb' }));
  app.use(express.urlencoded({ limit: '60mb', extended: true }));

  // API endpoint for server-assisted high-quality AVIF/WebP optimization
  app.post('/api/optimize', async (req: express.Request, res: express.Response) => {
    try {
      const {
        image, // base64 string
        format = 'avif', // 'avif' | 'webp'
        quality = 80,
        width,
        height,
        fit = 'inside',
        sharpen = false,
        removeMetadata = true,
        watermarkText,
        watermarkFont = 'Arial, sans-serif',
        watermarkSize = 24,
        watermarkColor = '#ffffff',
        watermarkOpacity = 0.85,
      } = req.body;

      if (!image) {
        return res.status(400).json({ error: 'No image data provided' });
      }

      // Convert base64 data URL/pure base64 to target buffer
      const base64Content = image.includes(';base64,') ? image.split(';base64,')[1] : image;
      const buffer = Buffer.from(base64Content, 'base64');

      let pipeline = sharp(buffer);

      // Get image metadata first
      let metadata;
      try {
        metadata = await pipeline.metadata();
      } catch (err) {
        return res.status(400).json({ error: 'Invalid image data' });
      }

      // 1. Metadata settings
      if (!removeMetadata) {
        pipeline = pipeline.withMetadata();
      }

      // 2. Resize settings
      if (width || height) {
        let sharpFit: 'contain' | 'cover' | 'inside' = 'inside';
        if (fit === 'cover') sharpFit = 'cover';
        if (fit === 'contain') sharpFit = 'contain';

        pipeline = pipeline.resize({
          width: width ? Math.round(width) : undefined,
          height: height ? Math.round(height) : undefined,
          fit: sharpFit,
          background: { r: 255, g: 255, b: 255, alpha: 1 }
        });
      }

      // 3. Custom sharpening pass
      if (sharpen) {
        pipeline = pipeline.sharpen();
      }

      // 3.5. Dynamic watermark composite overlay (Lower-Left Corner)
      if (watermarkText && watermarkText.trim() !== '') {
        const imgWidth = width || metadata.width || 800;
        const imgHeight = height || metadata.height || 600;

        const size = watermarkSize || 24;
        const font = watermarkFont || 'Arial, sans-serif';
        const opacity = watermarkOpacity || 0.85;
        const color = watermarkColor || '#ffffff';

        // Escape text for valid SVG compilation
        const escapedText = watermarkText
          .replace(/&/g, '&')
          .replace(/</g, '<')
          .replace(/>/g, '>')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');

        // Put margin offset at 4% of target dimension
        const offsetX = Math.round(imgWidth * 0.04);
        const offsetY = Math.round(imgHeight * 0.04);

        // Generate full-size overlay SVG to prevent alignment clipping issues
        const svgOverlay = `
          <svg width="${imgWidth}" height="${imgHeight}" viewBox="0 0 ${imgWidth} ${imgHeight}" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <filter id="text-drop-shadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="1.5" dy="1.5" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.9"/>
              </filter>
            </defs>
            <text 
              x="${offsetX}" 
              y="${imgHeight - offsetY}" 
              font-family="${font}" 
              font-size="${size}px" 
              fill="${color}" 
              opacity="${opacity}"
              filter="url(#text-drop-shadow)"
              dominant-baseline="alphabetic"
              text-anchor="start"
              font-weight="bold"
            >${escapedText}</text>
          </svg>
        `;

        pipeline = pipeline.composite([{ input: Buffer.from(svgOverlay), top: 0, left: 0 }]);
      }

      // 4. Set Format configuration & Quality
      // Ensure we always process the image in the correct color space for AVIF
      if (format === 'avif') {
        pipeline = pipeline
          .toColorspace('srgb')
          .avif({ quality: Math.round(quality), effort: 4 });
      } else {
        pipeline = pipeline
          .toColorspace('srgb')
          .webp({ quality: Math.round(quality) });
      }

      const outputBuffer = await pipeline.toBuffer();
      const outputBase64 = outputBuffer.toString('base64');
      const outputMime = format === 'avif' ? 'image/avif' : 'image/webp';

      return res.json({
        success: true,
        image: `data:${outputMime};base64,${outputBase64}`,
        format,
        size: outputBuffer.length,
        // Add the output MIME type so the client can verify
        mimeType: outputMime,
      });
    } catch (error: any) {
      console.error('Server sharp compression error:', error);
      return res.status(500).json({ error: error.message || 'Image processing failed' });
    }
  });

  // Serve static UI assets or fallback to Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    // Save original argv and restore after Vite is created
    // to avoid Vite interpreting our custom args
    const savedArgv = process.argv;
    (process as any).argv = [savedArgv[0], savedArgv[1]];
    
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    
    (process as any).argv = savedArgv;
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();