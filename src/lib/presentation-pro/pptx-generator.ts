import pptxgen from 'pptxgenjs';
import { PresentationV2, SlideItem } from '@/types/presentation-v2';
import { THEME_REGISTRY, ThemeId } from './themes';
import { fetchInlineAssets } from '@/lib/export/document';

export async function exportToPptx(presentation: PresentationV2, themeId: ThemeId = 'apple-keynote') {
  const pptx = new pptxgen();

  // pptxgenjs does not fetch anything when `addImage` is called — it queues the URL and pulls it
  // with XMLHttpRequest inside `writeFile()`, which is CORS-gated. Every slide picture therefore
  // either vanished from the exported deck or failed the whole export late. Resolving the bytes
  // up front through the server-side proxy takes the browser out of it.
  const remoteMedia = presentation.slides
    .map(slide => slide.content.mediaUrl || '')
    .filter(url => /^https?:\/\//i.test(url));
  const inlinedMedia = remoteMedia.length ? await fetchInlineAssets(remoteMedia) : {};

  /** The embeddable form of a slide's picture, or null when it could not be inlined. */
  const mediaData = (url?: string): string | null => {
    if (!url) return null;
    if (url.startsWith('data:')) return url;
    return inlinedMedia[url] || null;
  };
  const theme = THEME_REGISTRY[themeId];
  const themeStyles = theme.styles;

  // 1. Setup Master Slide based on Theme
  // To keep it dynamic, we use the theme's colors and fonts.
  // We rasterize or simulate the background as much as possible.
  pptx.layout = 'LAYOUT_16x9';

  // Base text formatting derived from theme
  const titleProps: pptxgen.TextPropsOptions = {
    fontFace: themeStyles.fontFamilyHeading,
    color: themeStyles.headingColor.replace('#', ''),
    bold: true,
  };

  const bodyProps: pptxgen.TextPropsOptions = {
    fontFace: themeStyles.fontFamilyBody,
    color: themeStyles.textColor.replace('#', ''),
  };
  
  const accentColor = themeStyles.primaryColor.replace('#', '');
  const bgColor = themeStyles.backgroundColor.replace('#', '');
  
  // Define a master slide
  pptx.defineSlideMaster({
    title: 'MASTER_SLIDE',
    background: { color: bgColor },
    // We could add theme.decorations here if we map them to shapes, 
    // but for now, solid background color + subtle elements
    objects: [
      // Optional: Add a top accent bar
      { rect: { x: 0, y: 0, w: '100%', h: 0.1, fill: { color: accentColor } } }
    ],
  });

  // 2. Loop through slides and map to PptxGenJS objects based on layout Component
  presentation.slides.forEach((slide) => {
    const pptxSlide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

    // Ensure we handle text safely
    const titleText = slide.content.title || '';
    const subtitleText = slide.content.subtitle || '';
    const bodyText = slide.content.bodyText || '';

    type Coord = number | `${number}%`;
    const addMedia = (x: Coord, y: Coord, w: Coord, h: Coord) => {
      const data = mediaData(slide.content.mediaUrl);
      if (data) {
        pptxSlide.addImage({ data, x, y, w, h, sizing: { type: 'cover', w, h } });
      }
    };

    // Layout Router for PPTX
    switch (slide.layoutComponent) {
      case 'Hero':
      case 'Section':
        if (slide.content.mediaUrl) {
          // Split Right (Default variant for hero with media)
          addMedia('50%', 0, '50%', '100%');
          pptxSlide.addText(titleText, { ...titleProps, x: '5%', y: '30%', w: '40%', fontSize: 44 });
          if (subtitleText) pptxSlide.addText(subtitleText, { ...bodyProps, color: accentColor, x: '5%', y: '50%', w: '40%', fontSize: 24, bold: true });
          if (bodyText) pptxSlide.addText(bodyText, { ...bodyProps, x: '5%', y: '60%', w: '40%', fontSize: 16 });
        } else {
          // Center minimal
          pptxSlide.addText(titleText, { ...titleProps, x: '10%', y: '40%', w: '80%', fontSize: 48, align: 'center' });
          if (subtitleText) pptxSlide.addText(subtitleText, { ...bodyProps, color: accentColor, x: '10%', y: '60%', w: '80%', fontSize: 24, align: 'center' });
        }
        break;

      case 'Quote':
        if (slide.content.mediaUrl) addMedia(0, 0, '100%', '100%');
        // Overlay box if media exists
        if (slide.content.mediaUrl) {
           pptxSlide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: '100%', fill: { color: '000000', transparency: 70 } });
           titleProps.color = 'FFFFFF';
        }
        pptxSlide.addText('"', { ...titleProps, x: '10%', y: '15%', w: '80%', fontSize: 120, align: 'center', color: accentColor, transparency: 80 });
        pptxSlide.addText(titleText, { ...titleProps, x: '10%', y: '35%', w: '80%', fontSize: 36, align: 'center' });
        if (subtitleText) pptxSlide.addText(`— ${subtitleText}`, { ...bodyProps, color: accentColor, x: '10%', y: '65%', w: '80%', fontSize: 20, align: 'center', bold: true });
        break;

      case 'Metrics':
      case 'Chart':
        pptxSlide.addText(titleText, { ...titleProps, x: '5%', y: '10%', w: '90%', fontSize: 36 });
        if (subtitleText) pptxSlide.addText(subtitleText, { ...bodyProps, color: accentColor, x: '5%', y: '22%', w: '90%', fontSize: 20 });
        
        if (slide.content.items && slide.content.items.length > 0) {
          const itemCount = slide.content.items.length;
          const widthPerItem = 90 / itemCount;
          slide.content.items.forEach((item: SlideItem, i: number) => {
            const xPos = 5 + (i * widthPerItem);
            pptxSlide.addText(item.value || '', { ...titleProps, color: accentColor, x: `${xPos}%`, y: '45%', w: `${widthPerItem - 2}%`, fontSize: 48, align: 'center' });
            pptxSlide.addText(item.heading || '', { ...titleProps, x: `${xPos}%`, y: '65%', w: `${widthPerItem - 2}%`, fontSize: 18, align: 'center' });
            pptxSlide.addText(item.text || '', { ...bodyProps, x: `${xPos}%`, y: '75%', w: `${widthPerItem - 2}%`, fontSize: 12, align: 'center' });
          });
        }
        break;

      case 'Timeline':
      case 'Process':
        pptxSlide.addText(titleText, { ...titleProps, x: '5%', y: '10%', w: '90%', fontSize: 36, align: 'center' });
        if (subtitleText) pptxSlide.addText(subtitleText, { ...bodyProps, color: accentColor, x: '5%', y: '22%', w: '90%', fontSize: 20, align: 'center' });
        
        if (slide.content.items && slide.content.items.length > 0) {
          // Line
          pptxSlide.addShape(pptx.ShapeType.line, { x: '10%', y: '50%', w: '80%', h: 0, line: { color: accentColor, width: 2 } });
          const itemCount = Math.min(slide.content.items.length, 4);
          const widthPerItem = 80 / (itemCount > 1 ? itemCount - 1 : 1);
          
          slide.content.items.slice(0, 4).forEach((item: SlideItem, i: number) => {
            const xPos = 10 + (i * widthPerItem);
            // Circle
            const shapeTypes = pptx.ShapeType as unknown as Record<string, typeof pptx.ShapeType.ellipse>;
            pptxSlide.addShape(shapeTypes.oval || shapeTypes.ellipse || 'ellipse', { x: `${xPos - 2}%`, y: '46%', w: '4%', h: '8%', fill: { color: bgColor }, line: { color: accentColor, width: 3 } });
            pptxSlide.addText(`${i + 1}`, { fontFace: themeStyles.fontFamilyHeading, color: accentColor, x: `${xPos - 2}%`, y: '46%', w: '4%', h: '8%', fontSize: 14, align: 'center', valign: 'middle', bold: true });
            
            // Text
            pptxSlide.addText(item.heading || '', { ...titleProps, x: `${xPos - 7.5}%`, y: '58%', w: '15%', fontSize: 16, align: 'center' });
            pptxSlide.addText(item.text || '', { ...bodyProps, x: `${xPos - 7.5}%`, y: '68%', w: '15%', fontSize: 12, align: 'center' });
          });
        }
        break;

      case 'Comparison':
      case 'Cards':
      default:
        pptxSlide.addText(titleText, { ...titleProps, x: '5%', y: '5%', w: '90%', fontSize: 32 });
        if (subtitleText) pptxSlide.addText(subtitleText, { ...bodyProps, color: accentColor, x: '5%', y: '16%', w: '90%', fontSize: 18 });
        if (bodyText) pptxSlide.addText(bodyText, { ...bodyProps, x: '5%', y: '25%', w: '90%', h: '10%', fontSize: 14 });

        if (slide.content.items && slide.content.items.length > 0) {
          const itemCount = slide.content.items.length;
          const isTwoGrid = itemCount <= 2;
          const yStartNum = bodyText ? 40 : 30;
          const widthPerItem = isTwoGrid ? 40 : 28;
          const xGap = isTwoGrid ? 10 : 4;
          // Mirrors the on-screen grid-cols-2 / grid-cols-3 behavior: beyond that many items,
          // wrap to a new row instead of running items off the right edge of the slide (the
          // previous single-row layout put a 4th+ item at x >= 101%, off the slide entirely).
          const columns = isTwoGrid ? 2 : 3;
          const rows = Math.ceil(itemCount / columns);
          const rowHeight = Math.min(45, (95 - yStartNum) / rows);

          slide.content.items.forEach((item: SlideItem, i: number) => {
            const col = i % columns;
            const row = Math.floor(i / columns);
            const xPos = 5 + (col * (widthPerItem + xGap));
            const rowY = yStartNum + (row * rowHeight);

            // Card background based on theme style
            if (themeStyles.cardStyle === 'shadow' || themeStyles.cardStyle === 'border') {
               pptxSlide.addShape(pptx.ShapeType.rect, { x: `${xPos}%`, y: `${rowY}%`, w: `${widthPerItem}%`, h: `${rowHeight - 2}%`, fill: { color: themeStyles.cardStyle === 'shadow' ? 'FFFFFF' : bgColor }, line: themeStyles.cardStyle === 'border' ? { color: accentColor } : undefined });
            }

            if (item.value) {
              pptxSlide.addText(item.value, { ...titleProps, color: accentColor, x: `${xPos + 2}%`, y: `${rowY + 5}%`, w: `${widthPerItem - 4}%`, fontSize: 36 });
            }
            pptxSlide.addText(item.heading || '', { ...titleProps, x: `${xPos + 2}%`, y: `${rowY + 20}%`, w: `${widthPerItem - 4}%`, fontSize: 18 });
            pptxSlide.addText(item.text || '', { ...bodyProps, x: `${xPos + 2}%`, y: `${rowY + 32}%`, w: `${widthPerItem - 4}%`, fontSize: 14 });
          });
        }
        break;
    }
    
    // Slide Notes
    if (slide.speakerNotes) {
      pptxSlide.addNotes(slide.speakerNotes);
    }
  });

  // 3. Save the presentation
  const fileName = `Presentation_${presentation.title.replace(/\s+/g, '_')}_${new Date().getTime()}.pptx`;
  await pptx.writeFile({ fileName });
}
