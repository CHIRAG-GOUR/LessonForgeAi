import { SlideV2, PresentationV2 } from '@/types/presentation-v2';
import { ReactNode } from 'react';

export interface LayoutProps {
  slide: SlideV2;
  theme: PresentationV2['theme'];
  hasMedia: boolean;
  mediaComponent: ReactNode;
  variant: number;
  textContent: (align?: 'left' | 'center' | 'right') => ReactNode;
}
