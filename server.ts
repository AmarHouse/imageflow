import express from 'express';
import path from 'path';
import sharp from 'sharp';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();

  const portIndex = process.argv.indexOf('--port');
  const PORT = portIndex !== -1
    ? parseInt(process.argv[portIndex + 1]) || 3000
    : parseInt(process.env.PORT || '3000');

  app.use(express.json({ limit: '60mb' }));
  app.use(express.urlencoded({ limit: '60mb', extended: true }));

  app.post('/api/optimize', async (req: express.Request, res: express.Response) => {
    try {
      const {
        image,
        format = 'avif',
        quality = 80,
        width,
        height,
        fit = 'inside',
        sharpen = false,
        blur = 0,
        grayscale = false,
        contrast = 100,
        brightness = 100,
        saturation = 100,
        flipHorizontal = false,
        flipVertical = false,
        rotateDegree = 0,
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

      const base64Content = image.includes(';base64,') ? image.split(';base64,')[1] : image;
      const buffer = Buffer.from(base64Content, 'base64');

      let pipeline = sharp(buffer);

      let metadata;
      try {
        metadata = await pipeline.metadata();
      } catch (err) {
        return res.status(400).json({ error: 'Invalid image data' });
      }

      // Metadata settings
      if (!removeMetadata) {
        pipeline = pipeline.withMetadata();
      }

      // Resize
      if (width || height) {
        let sharpFit: 'contain' | 'cover' | 'inside' = 'inside';
        if (fit === 'cover') sharpFit = 'cover';
        if (fit === 'contain') sharpFit = 'contain';

        pipeline = pipeline.resize({
          width: width ? Math.round(width) : undefined,
          height: height ? Math.round(height) : undefined,
          fit: sharpFit,
          background: { r: 255, g: 255, b: 255, alpha: 1 },
        });
      }

      // Sharpen
      if (sharpen) {
        pipeline = pipeline.sharpen({ sigma: 1.2, m1: 0.5, m2: 0.8 });
      }

      // Blur
      if (blur > 0) {
        pipeline = pipeline.blur(Math.min(blur, 10));
      }

      // Grayscale
      if (grayscale) {
        pipeline = pipeline.grayscale();
      }

      // Brightness/Contrast/Saturation modulation
      if (brightness !== 100 || saturation !== 100) {
        pipeline = pipeline.modulate({
          brightness: brightness / 100,
          saturation: saturation / 100,
        });
      }

      // Linear contrast adjustment
      if (contrast !== 100) {
        const factor = contrast / 100;
        // Simple contrast multiplication: output = input * factor
        pipeline = pipeline.linear(factor, 0);
      }

      // Flip/Flop
      if (flipHorizontal) {
        pipeline = pipeline.flop();
      }
      if (flipVertical) {
        pipeline = pipeline.flip();
      }

      // Rotation (only 0, 90, 180, 270 for performance)
      if (rotateDegree !== 0) {
        pipeline = pipeline.rotate(rotateDegree, { background: { r: 255, g: 255, b: 255, alpha: 1 } });
      }

      // Watermark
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
      }

      // Format encoding
      switch (format) {
        case 'avif':
          pipeline = pipeline.toColorspace('srgb').avif({ quality: Math.round(quality), effort: 4 });
          break;
        case 'jpeg':
          pipeline = pipeline.jpeg({ quality: Math.round(quality), mozjpeg: true });
          break;
        case 'png':
          pipeline = pipeline.png({ compressionLevel: 9, palette: quality < 50 });
          break;
        default:
          pipeline = pipeline.toColorspace('srgb').webp({ quality: Math.round(quality) });
      }

      const outputBuffer = await pipeline.toBuffer();
      const outputBase64 = outputBuffer.toString('base64');
      const outputMime = format === 'avif' ? 'image/avif' 
        : format === 'jpeg' ? 'image/jpeg'
        : format === 'png' ? 'image/png'
        : 'image/webp';

      return res.json({
        success: true,
        image: `data:${outputMime};base64,${outputBase64}`,
        format,
        size: outputBuffer.length,
        mimeType: outputMime,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'Image processing failed' });
    }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  if (process.env.NODE_ENV !== 'production') {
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