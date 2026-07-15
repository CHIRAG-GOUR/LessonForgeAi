import { PresentationSlide, ThemeConfig } from '@/types/presentation-v2';
import { ReactNode } from 'react';

export interface LayoutProps {
  slide: PresentationSlide;
  theme: ThemeConfig;
  hasMedia: boolean;
  mediaComponent: ReactNode;
  variant: number;
  textContent: (align?: 'left' | 'center' | 'right') => ReactNode;
}
