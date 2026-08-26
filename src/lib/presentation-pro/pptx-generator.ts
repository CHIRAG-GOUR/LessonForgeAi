import pptxgen from 'pptxgenjs';
import type { PresentationV2, SlideItem } from '@/types/presentation-v2';
import { THEME_REGISTRY, type ThemeId } from './themes';
import { fetchInlineAssets } from '@/lib/export/document';
import { parseValue } from './parse-value';
import { applyLevel, notesForLevel } from './apply-level';
import type { DifferentiationLevel } from '@/types/presentation-v2';

export async function exportToPptx(
  presentation: PresentationV2,
  themeId: ThemeId = 'apple-keynote',
  /** Which pitch to export. The deck holds all three; a file can only be one of them. */
  level: DifferentiationLevel = 'core'
) {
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
  //
  // Geometry is in inches against the real 10 x 5.625in slide, not percentages.
  //
  // Percentages are what broke this. Card rows were positioned with offsets measured as a share
  // of the whole slide (heading at rowY + 20, text at rowY + 32) while the row itself was only
  // 27.5% tall, so a second row of cards put its body text at y = 99.5% — past the bottom edge
  // of the slide. Every four-item slide silently lost its bottom row. Inches make the bound
  // checkable: a box either fits inside 5.625 or it does not.
  const SLIDE_W = 10;
  const SLIDE_H = 5.625;
  const MARGIN = 0.5;
  /** Text is never allowed past this line, which leaves the bottom edge clear. */
  const SAFE_BOTTOM = SLIDE_H - 0.3;

  const cardFill =
    themeStyles.mode === 'dark'
      ? { color: themeStyles.headingColor.replace('#', ''), transparency: 92 }
      : { color: 'FFFFFF', transparency: themeStyles.cardStyle === 'flat' ? 35 : 0 };

  presentation.slides.forEach((slide) => {
    const pptxSlide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

    // The exported file is whichever pitch was on screen. A teacher who switched to Support and
    // then exported wants the support handout, not the core one they were not looking at.
    const content = applyLevel(slide.content, level);

    const titleText = content.title || '';
    const subtitleText = content.subtitle || '';
    const bodyText = content.bodyText || '';
    const items: SlideItem[] = Array.isArray(content.items) ? content.items : [];
    const rawPicture = mediaData(content.mediaUrl);

    // A picture the teacher moved or resized by hand keeps that position here. Its frame is stored
    // as percentages of the slide, which convert straight into inches — the whole reason the
    // editor stores percentages rather than pixels. Placing it up front also means the layout
    // below sees no picture and lays its text across the full slide, matching the editor.
    const frame = content.mediaFrame;
    if (rawPicture && frame) {
      const w = (frame.w / 100) * SLIDE_W;
      const h = (frame.h / 100) * SLIDE_H;
      pptxSlide.addImage({
        data: rawPicture,
        x: (frame.x / 100) * SLIDE_W,
        y: (frame.y / 100) * SLIDE_H,
        w, h,
        sizing: { type: 'cover', w, h },
      });
    }
    const picture = frame ? null : rawPicture;

    /**
     * Every text box declares its height and shrinks to fit it.
     *
     * Without an explicit `h`, PowerPoint grows the box downward to fit whatever is in it and
     * runs it straight over the shape below. Every text box in the previous exporter had h = 0.
     */
    const text = (
      content: string,
      opts: pptxgen.TextPropsOptions & { x: number; y: number; w: number; h: number }
    ) => {
      if (!content) return;
      pptxSlide.addText(content, { valign: 'top', fit: 'shrink', wrap: true, ...opts });
    };

    /** Draws the title, and any subtitle and lead-in under it. Returns the y to continue from. */
    const addHeader = (width: number): number => {
      let y = MARGIN;
      const titleH = 0.85;
      text(titleText, { ...titleProps, x: MARGIN, y, w: width, h: titleH, fontSize: 28 });
      y += titleH + 0.05;
      if (subtitleText) {
        text(subtitleText, { ...bodyProps, color: accentColor, bold: true, x: MARGIN, y, w: width, h: 0.4, fontSize: 16 });
        y += 0.45;
      }
      if (bodyText) {
        text(bodyText, { ...bodyProps, x: MARGIN, y, w: width, h: 0.62, fontSize: 13 });
        y += 0.7;
      }
      return y;
    };

    /** One card: background, then figure, heading and text stacked inside its own bounds. */
    const addCard = (item: SlideItem, x: number, y: number, w: number, h: number) => {
      pptxSlide.addShape(pptx.ShapeType.roundRect, {
        x, y, w, h,
        fill: cardFill,
        line: themeStyles.cardStyle === 'border'
          ? { color: accentColor, width: 1 }
          : { color: accentColor, width: 0.75, transparency: 70 },
        rectRadius: 0.06,
      });

      const padX = 0.16;
      const innerX = x + padX;
      const innerW = w - padX * 2;
      let cy = y + 0.12;
      const bottom = y + h - 0.1;

      if (item.value) {
        const vh = Math.min(0.62, h * 0.3);
        text(String(item.value), { ...titleProps, color: accentColor, x: innerX, y: cy, w: innerW, h: vh, fontSize: 26 });
        cy += vh;
      }
      const headH = Math.min(0.42, Math.max(0.2, (bottom - cy) * 0.4));
      text(item.heading || '', { ...titleProps, x: innerX, y: cy, w: innerW, h: headH, fontSize: 14 });
      cy += headH + 0.04;

      // Whatever vertical room is genuinely left, and never a negative box.
      const textH = Math.max(0.2, bottom - cy);
      text(item.text || '', { ...bodyProps, x: innerX, y: cy, w: innerW, h: textH, fontSize: 11 });
    };

    /** Lays items into a grid that is guaranteed to end above SAFE_BOTTOM. */
    const addGrid = (top: number, left: number, width: number, count: number) => {
      if (count <= 0) return;
      const columns = count <= 2 ? count : count <= 4 ? 2 : 3;
      const rows = Math.ceil(count / columns);
      const gap = 0.16;
      const cardW = (width - gap * (columns - 1)) / columns;
      const cardH = (SAFE_BOTTOM - top - gap * (rows - 1)) / rows;
      if (cardH <= 0.3) return;

      items.slice(0, count).forEach((item, i) => {
        const col = i % columns;
        const row = Math.floor(i / columns);
        addCard(item, left + col * (cardW + gap), top + row * (cardH + gap), cardW, cardH);
      });
    };

    switch (slide.layoutComponent) {
      case 'Hero':
      case 'Section': {
        if (picture) {
          pptxSlide.addImage({ data: picture, x: SLIDE_W / 2, y: 0, w: SLIDE_W / 2, h: SLIDE_H, sizing: { type: 'cover', w: SLIDE_W / 2, h: SLIDE_H } });
          const w = SLIDE_W / 2 - MARGIN * 2;
          text(titleText, { ...titleProps, x: MARGIN, y: 1.2, w, h: 1.7, fontSize: 34, valign: 'bottom' });
          if (subtitleText) text(subtitleText, { ...bodyProps, color: accentColor, bold: true, x: MARGIN, y: 3.0, w, h: 0.5, fontSize: 18 });
          const bodyY = subtitleText ? 3.55 : 3.0;
          if (bodyText) text(bodyText, { ...bodyProps, x: MARGIN, y: bodyY, w, h: SAFE_BOTTOM - bodyY, fontSize: 13 });
        } else {
          const w = SLIDE_W - MARGIN * 2;
          text(titleText, { ...titleProps, x: MARGIN, y: 1.5, w, h: 1.8, fontSize: 40, align: 'center', valign: 'bottom' });
          if (subtitleText) text(subtitleText, { ...bodyProps, color: accentColor, x: MARGIN, y: 3.4, w, h: 0.5, fontSize: 20, align: 'center' });
          const bodyY = subtitleText ? 3.95 : 3.4;
          if (bodyText) text(bodyText, { ...bodyProps, x: MARGIN, y: bodyY, w, h: SAFE_BOTTOM - bodyY, fontSize: 14, align: 'center' });
        }
        break;
      }

      case 'Quote': {
        if (picture) {
          pptxSlide.addImage({ data: picture, x: 0, y: 0, w: SLIDE_W, h: SLIDE_H, sizing: { type: 'cover', w: SLIDE_W, h: SLIDE_H } });
          pptxSlide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: SLIDE_W, h: SLIDE_H, fill: { color: '000000', transparency: 40 } });
        }
        const quoteColor = picture ? 'FFFFFF' : themeStyles.headingColor.replace('#', '');
        const w = SLIDE_W - MARGIN * 4;
        text(titleText, { ...titleProps, color: quoteColor, x: MARGIN * 2, y: 1.5, w, h: 2.2, fontSize: 28, align: 'center', valign: 'middle', italic: true });
        if (subtitleText) text(`— ${subtitleText}`, { ...bodyProps, color: accentColor, bold: true, x: MARGIN * 2, y: 3.9, w, h: 0.5, fontSize: 16, align: 'center' });
        break;
      }

      case 'Chart': {
        // Drawn as bars here too. Exporting a chart as a row of large numerals would show the
        // figures but not their relationship, and would disagree with what the editor shows.
        const top = addHeader(SLIDE_W - MARGIN * 2);
        const bars = items.slice(0, 6);
        if (bars.length > 0) {
          const magnitudes = bars.map(item => parseValue(item.value));
          const largest = Math.max(...magnitudes.map(m => (m === null ? 0 : Math.abs(m))), 0);
          const rowH = Math.min(0.62, (SAFE_BOTTOM - top) / bars.length);
          const trackW = (SLIDE_W - MARGIN * 2) * 0.72;
          const labelW = (SLIDE_W - MARGIN * 2) - trackW - 0.15;

          bars.forEach((item, i) => {
            const y = top + i * rowH;
            const magnitude = magnitudes[i];
            const fraction = magnitude !== null && largest > 0 ? Math.abs(magnitude) / largest : 0;

            text(item.heading || '', { ...titleProps, x: MARGIN, y, w: labelW, h: rowH * 0.9, fontSize: 12, valign: 'middle' });

            const trackX = MARGIN + labelW + 0.15;
            const barH = Math.min(0.2, rowH * 0.34);
            const barY = y + (rowH - barH) / 2;
            pptxSlide.addShape(pptx.ShapeType.roundRect, {
              x: trackX, y: barY, w: trackW, h: barH,
              fill: { color: accentColor, transparency: 88 }, line: { color: accentColor, transparency: 100 },
              rectRadius: barH / 2,
            });
            if (fraction > 0) {
              pptxSlide.addShape(pptx.ShapeType.roundRect, {
                x: trackX, y: barY, w: Math.max(trackW * fraction, 0.08), h: barH,
                fill: { color: accentColor }, line: { color: accentColor, transparency: 100 },
                rectRadius: barH / 2,
              });
            }
            text(String(item.value || ''), {
              ...titleProps, color: accentColor,
              x: trackX, y: barY + barH, w: trackW, h: Math.max(0.15, rowH * 0.4 - barH),
              fontSize: 10, align: 'right',
            });
          });
        }
        break;
      }

      case 'Metrics': {
        const top = addHeader(SLIDE_W - MARGIN * 2);
        const count = Math.min(items.length, 4);
        if (count > 0) {
          const gap = 0.2;
          const w = (SLIDE_W - MARGIN * 2 - gap * (count - 1)) / count;
          const h = SAFE_BOTTOM - top;
          items.slice(0, count).forEach((item, i) => {
            const x = MARGIN + i * (w + gap);
            text(String(item.value || ''), { ...titleProps, color: accentColor, x, y: top, w, h: h * 0.42, fontSize: 40, align: 'center', valign: 'bottom' });
            text(item.heading || '', { ...titleProps, x, y: top + h * 0.44, w, h: h * 0.2, fontSize: 14, align: 'center' });
            text(item.text || '', { ...bodyProps, x, y: top + h * 0.66, w, h: h * 0.34, fontSize: 11, align: 'center' });
          });
        }
        break;
      }

      case 'Timeline':
      case 'Process': {
        const top = addHeader(SLIDE_W - MARGIN * 2);
        const count = Math.min(items.length, 4);
        if (count > 0) {
          const w = (SLIDE_W - MARGIN * 2) / count;
          const lineY = top + 0.28;
          pptxSlide.addShape(pptx.ShapeType.line, { x: MARGIN + w / 2, y: lineY, w: (SLIDE_W - MARGIN * 2) - w, h: 0, line: { color: accentColor, width: 2 } });
          items.slice(0, count).forEach((item, i) => {
            const x = MARGIN + i * w;
            const cx = x + w / 2;
            pptxSlide.addShape(pptx.ShapeType.ellipse, { x: cx - 0.16, y: lineY - 0.16, w: 0.32, h: 0.32, fill: { color: bgColor }, line: { color: accentColor, width: 2 } });
            pptxSlide.addText(String(i + 1), { fontFace: themeStyles.fontFamilyHeading, color: accentColor, bold: true, x: cx - 0.16, y: lineY - 0.16, w: 0.32, h: 0.32, fontSize: 11, align: 'center', valign: 'middle' });
            text(item.heading || '', { ...titleProps, x: x + 0.06, y: lineY + 0.3, w: w - 0.12, h: 0.42, fontSize: 13, align: 'center' });
            text(item.text || '', { ...bodyProps, x: x + 0.06, y: lineY + 0.74, w: w - 0.12, h: SAFE_BOTTOM - (lineY + 0.74), fontSize: 11, align: 'center' });
          });
        }
        break;
      }

      case 'Comparison':
      case 'Cards':
      default: {
        // The picture used to be dropped entirely here. Cards, Comparison and Standard are most
        // of a deck, so most of the images the tool generated — and charged for — never reached
        // the exported file. It takes the right-hand third and the cards use what remains.
        const hasPicture = Boolean(picture);
        const contentW = hasPicture ? SLIDE_W * 0.62 - MARGIN : SLIDE_W - MARGIN * 2;
        if (picture) {
          pptxSlide.addImage({ data: picture, x: SLIDE_W * 0.64, y: 0, w: SLIDE_W * 0.36, h: SLIDE_H, sizing: { type: 'cover', w: SLIDE_W * 0.36, h: SLIDE_H } });
        }
        const top = addHeader(contentW);
        addGrid(top, MARGIN, contentW, Math.min(items.length, hasPicture ? 4 : 6));
        break;
      }
    }

    const notes = notesForLevel(slide, level);
    if (notes) {
      pptxSlide.addNotes(notes);
    }
  });

  // 3. Save the presentation
  const fileName = `Presentation_${presentation.title.replace(/\s+/g, '_')}_${new Date().getTime()}.pptx`;
  await pptx.writeFile({ fileName });
}
