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

  console.log(`[ImageFlow Server] Starting on port ${PORT}...`);
  console.log(`[ImageFlow Server] NODE_ENV: ${process.env.NODE_ENV || 'development'}`);

  // Increase payload limit for processing full-resolution camera photos
  app.use(express.json({ limit: '60mb' }));
  app.use(express.urlencoded({ limit: '60mb', extended: true }));

  // API endpoint for server-assisted high-quality AVIF/WebP optimization
  app.post('/api/optimize', async (req: express.Request, res: express.Response) => {
    const startTime = Date.now();
    console.log(`[API /api/optimize] Request received - format: ${req.body.format}, quality: ${req.body.quality}, width: ${req.body.width}, height: ${req.body.height}`);
    
    try {
      const {
        image,
        format = 'avif',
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
        console.log('[API /api/optimize] ERROR: No image data provided');
        return res.status(400).json({ error: 'No image data provided' });
      }

      // Convert base64 data URL/pure base64 to target buffer
      const base64Content = image.includes(';base64,') ? image.split(';base64,')[1] : image;
      const buffer = Buffer.from(base64Content, 'base64');
      
      console.log(`[API /api/optimize] Image buffer size: ${buffer.length} bytes`);

      let pipeline = sharp(buffer);

      // Get image metadata first
      let metadata;
      try {
        metadata = await pipeline.metadata();
        console.log(`[API /api/optimize] Original image: ${metadata.width}x${metadata.height}, format: ${metadata.format}, channels: ${metadata.channels}`);
      } catch (err) {
        console.log('[API /api/optimize] ERROR: Invalid image data');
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
        
        console.log(`[API /api/optimize] Resizing to ${width}x${height}, fit: ${sharpFit}`);
      }

      // 3. Custom sharpening pass
      if (sharpen) {
        pipeline = pipeline.sharpen();
        console.log('[API /api/optimize] Applying sharpening');
      }

      // 3.5. Dynamic watermark composite overlay (Lower-Left Corner)
      if (watermarkText && watermarkText.trim() !== '') {
        const imgWidth = width || metadata.width || 800;
        const imgHeight = height || metadata.height || 600;

        const size = watermarkSize || 24;
        const font = watermarkFont || 'Arial, sans-serif';
        const opacity = watermarkOpacity || 0.85;
        const color = watermarkColor || '#ffffff';

        const escapedText = watermarkText
          .replace(/&/g, '&')
          .replace(/</g, '<')
          .replace(/>/g, '>')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');

        const offsetX = Math.round(imgWidth * 0.04);
        const offsetY = Math.round(imgHeight * 0.04);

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
        console.log('[API /api/optimize] Adding watermark');
      }

      // 4. Set Format configuration & Quality
      console.log(`[API /api/optimize] Encoding to ${format} with quality ${quality}`);
      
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

      const duration = Date.now() - startTime;
      console.log(`[API /api/optimize] SUCCESS - Output size: ${outputBuffer.length} bytes, format: ${format}, duration: ${duration}ms`);

      return res.json({
        success: true,
        image: `data:${outputMime};base64,${outputBase64}`,
        format,
        size: outputBuffer.length,
        mimeType: outputMime,
      });
    } catch (error: any) {
      const duration = Date.now() - startTime;
      console.error(`[API /api/optimize] ERROR after ${duration}ms:`, error.message || error);
      return res.status(500).json({ error: error.message || 'Image processing failed' });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Serve static UI assets or fallback to Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    console.log('[ImageFlow Server] Starting Vite in middleware mode...');
    const savedArgv = process.argv;
    (process as any).argv = [savedArgv[0], savedArgv[1]];

    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    (process as any).argv = savedArgv;
    app.use(vite.middlewares);
    console.log('[ImageFlow Server] Vite middleware ready');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ImageFlow Server] Server listening on port ${PORT}`);
    console.log(`[ImageFlow Server] API available at http://localhost:${PORT}/api/optimize`);
    console.log(`[ImageFlow Server] Health check at http://localhost:${PORT}/api/health`);
  });
}

startServer().catch((err) => {
  console.error('[ImageFlow Server] Failed to start:', err);
  process.exit(1);
});