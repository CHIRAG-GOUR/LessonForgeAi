export type ThemeId = 
  | 'apple-keynote'
  | 'google-material'
  | 'microsoft-office'
  | 'startup-pitch'
  | 'finance-investment'
  | 'education-modern'
  | 'medical-healthcare'
  | 'creative-agency'
  | 'glassmorphism'
  | 'luxury-premium'
  | 'notebook-doodle'
  | 'abstract-mesh'
  | 'geometric-waves'
  | 'chrome-drift'
  | 'modern-business'
  | 'reveal-dracula'
  | 'marp-gaia';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  family: string;
  description: string;
  bestFor: string;
  previewUrl: string; // fallback if needed
  styles: {
    mode: 'light' | 'dark';
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    headingColor: string;
    fontFamilyHeading: string;
    fontFamilyBody: string;
    borderRadius: string;
    cardStyle: 'flat' | 'shadow' | 'glass' | 'border' | 'neumorphic';
    spacingScale: 'tight' | 'normal' | 'relaxed' | 'spacious';
    animationPreset: 'fade' | 'slide' | 'scale' | 'none';
    decorations?: 'none' | 'blobs' | 'grid' | 'dots' | 'notebook' | 'modern-shapes' | 'geometric-waves' | 'chrome-drift' | 'mesh-gradient';
    backgroundPattern?: string; // CSS inline style value for background
  };
}

export const THEME_REGISTRY: Record<ThemeId, ThemeConfig> = {
  'apple-keynote': {
    id: 'apple-keynote',
    name: 'Cupertino Minimal',
    family: 'Apple',
    description: 'Minimalist design with huge typography, soft gradients, and elegant spacing. Perfect for product reveals and high-end showcases.',
    bestFor: 'Product Launches, Keynotes',
    previewUrl: '/themes/apple-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#0071E3',
      secondaryColor: '#F5F5F7',
      accentColor: '#1D1D1F',
      backgroundColor: '#FFFFFF',
      textColor: '#424245',
      headingColor: '#1D1D1F',
      fontFamilyHeading: 'var(--font-inter)',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '24px',
      cardStyle: 'flat',
      spacingScale: 'spacious',
      animationPreset: 'fade'
    }
  },
  'google-material': {
    id: 'google-material',
    name: 'Material You',
    family: 'Material',
    description: 'Material 3 inspired design with floating cards, rounded UI, and bright, professional colors.',
    bestFor: 'Dashboards, Reports',
    previewUrl: '/themes/material-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#6750A4',
      secondaryColor: '#EADDFF',
      accentColor: '#381E72',
      backgroundColor: '#FEF7FF',
      textColor: '#49454F',
      headingColor: '#1D192B',
      fontFamilyHeading: 'var(--font-roboto, var(--font-inter))',
      fontFamilyBody: 'var(--font-roboto, var(--font-inter))',
      borderRadius: '16px',
      cardStyle: 'shadow',
      spacingScale: 'normal',
      animationPreset: 'slide'
    }
  },
  'microsoft-office': {
    id: 'microsoft-office',
    name: 'Enterprise Corporate',
    family: 'Corporate',
    description: 'Clean, structured, and highly professional. Perfect for executive summaries and board meetings.',
    bestFor: 'Corporate, B2B, Reports',
    previewUrl: '/themes/corporate-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#0F6CBD',
      secondaryColor: '#F3F2F1',
      accentColor: '#005A9E',
      backgroundColor: '#FFFFFF',
      textColor: '#323130',
      headingColor: '#201F1E',
      fontFamilyHeading: 'Arial, sans-serif',
      fontFamilyBody: 'Arial, sans-serif',
      borderRadius: '2px',
      cardStyle: 'border',
      spacingScale: 'tight',
      animationPreset: 'none'
    }
  },
  'startup-pitch': {
    id: 'startup-pitch',
    name: 'Unicorn Pitch',
    family: 'Startup',
    description: 'Dark mode by default, featuring vibrant purple/pink gradients, huge statistics, and deep contrast.',
    bestFor: 'Pitch Decks, Tech Startups',
    previewUrl: '/themes/startup-preview.png',
    styles: {
      mode: 'dark',
      primaryColor: '#8A2BE2',
      secondaryColor: '#1A1A2E',
      accentColor: '#FF3366',
      backgroundColor: '#0F0F1A',
      textColor: '#A0A0B0',
      headingColor: '#FFFFFF',
      fontFamilyHeading: 'var(--font-outfit, var(--font-inter))',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '12px',
      cardStyle: 'border',
      spacingScale: 'relaxed',
      animationPreset: 'scale'
    }
  },
  'finance-investment': {
    id: 'finance-investment',
    name: 'Wall Street',
    family: 'Finance',
    description: 'Dark navy and success green. Optimized for charts, KPIs, and financial reporting.',
    bestFor: 'Earnings, Financial Reviews',
    previewUrl: '/themes/finance-preview.png',
    styles: {
      mode: 'dark',
      primaryColor: '#00C853',
      secondaryColor: '#1E293B',
      accentColor: '#38BDF8',
      backgroundColor: '#0F172A',
      textColor: '#94A3B8',
      headingColor: '#F8FAFC',
      fontFamilyHeading: 'Georgia, serif',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '4px',
      cardStyle: 'shadow',
      spacingScale: 'normal',
      animationPreset: 'fade'
    }
  },
  'education-modern': {
    id: 'education-modern',
    name: 'EdTech Bright',
    family: 'Education',
    description: 'Friendly, bright, and accessible. Uses large icons, playful spacing, and highly readable typography.',
    bestFor: 'Lessons, Workshops, Training',
    previewUrl: '/themes/education-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#FF6B6B',
      secondaryColor: '#FFE3E3',
      accentColor: '#4ECDC4',
      backgroundColor: '#FFFFFF',
      textColor: '#495057',
      headingColor: '#2B2D42',
      fontFamilyHeading: 'var(--font-comic, var(--font-inter))',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '32px',
      cardStyle: 'flat',
      spacingScale: 'spacious',
      animationPreset: 'slide'
    }
  },
  'medical-healthcare': {
    id: 'medical-healthcare',
    name: 'Clinical Clean',
    family: 'Medical',
    description: 'Sterile whites, calming blues, and highly legible text for scientific and medical presentations.',
    bestFor: 'Healthcare, Science, Research',
    previewUrl: '/themes/medical-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#008E97',
      secondaryColor: '#E0F7FA',
      accentColor: '#005662',
      backgroundColor: '#FFFFFF',
      textColor: '#37474F',
      headingColor: '#263238',
      fontFamilyHeading: 'var(--font-inter)',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '12px',
      cardStyle: 'shadow',
      spacingScale: 'relaxed',
      animationPreset: 'fade'
    }
  },
  'creative-agency': {
    id: 'creative-agency',
    name: 'Avant Garde',
    family: 'Creative',
    description: 'Magazine-style layouts, brutalist touches, bold typography, and asymmetrical grids.',
    bestFor: 'Portfolios, Agencies, Design',
    previewUrl: '/themes/creative-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#FF4500',
      secondaryColor: '#F0F0F0',
      accentColor: '#000000',
      backgroundColor: '#FAFAFA',
      textColor: '#333333',
      headingColor: '#111111',
      fontFamilyHeading: 'Impact, sans-serif',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '0px',
      cardStyle: 'border',
      spacingScale: 'relaxed',
      animationPreset: 'slide'
    }
  },
  'glassmorphism': {
    id: 'glassmorphism',
    name: 'Aero Glass',
    family: 'Glassmorphism',
    description: 'Modern futuristic design featuring blurred panels, transparent cards, and vibrant background meshes.',
    bestFor: 'Web3, Futuristic Tech, AI',
    previewUrl: '/themes/glass-preview.png',
    styles: {
      mode: 'dark',
      primaryColor: '#FFFFFF',
      secondaryColor: 'rgba(255, 255, 255, 0.1)',
      accentColor: '#00F0FF',
      backgroundColor: '#120524', // Base, will be enhanced with CSS gradients
      textColor: 'rgba(255, 255, 255, 0.7)',
      headingColor: '#FFFFFF',
      fontFamilyHeading: 'var(--font-inter)',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '24px',
      cardStyle: 'glass',
      spacingScale: 'relaxed',
      animationPreset: 'scale'
    }
  },
  'luxury-premium': {
    id: 'luxury-premium',
    name: 'Noir Gold',
    family: 'Luxury',
    description: 'Black and gold color palette, elegant serif typography, and extreme minimalism.',
    bestFor: 'Real Estate, Fashion, High-end',
    previewUrl: '/themes/luxury-preview.png',
    styles: {
      mode: 'dark',
      primaryColor: '#D4AF37',
      secondaryColor: '#1A1A1A',
      accentColor: '#FFDF00',
      backgroundColor: '#0A0A0A',
      textColor: '#CCCCCC',
      headingColor: '#D4AF37',
      fontFamilyHeading: 'Playfair Display, serif',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '0px',
      cardStyle: 'flat',
      spacingScale: 'spacious',
      animationPreset: 'fade'
    }
  },
  'notebook-doodle': {
    id: 'notebook-doodle',
    name: 'Notebook Sketch',
    family: 'Creative',
    description: 'A playful notebook aesthetic with grid paper backgrounds and hand-drawn styling.',
    bestFor: 'Education, Brainstorming, Informal Pitches',
    previewUrl: '/themes/notebook-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#F25F5C',
      secondaryColor: '#FFE066',
      accentColor: '#247BA0',
      backgroundColor: '#FAF9F6',
      textColor: '#333333',
      headingColor: '#2C3E50',
      fontFamilyHeading: '"Comic Sans MS", "Chalkboard SE", sans-serif',
      fontFamilyBody: '"Comic Sans MS", "Chalkboard SE", sans-serif',
      borderRadius: '4px',
      cardStyle: 'border',
      spacingScale: 'relaxed',
      animationPreset: 'fade',
      decorations: 'notebook',
      backgroundPattern: 'repeating-linear-gradient(transparent, transparent 31px, #e5e5e5 31px, #e5e5e5 32px), repeating-linear-gradient(90deg, transparent, transparent 31px, #e5e5e5 31px, #e5e5e5 32px)'
    }
  },
  'abstract-mesh': {
    id: 'abstract-mesh',
    name: 'Abstract Mesh',
    family: 'Modern',
    description: 'Vibrant, colorful blurred mesh gradients for a highly creative and dynamic look.',
    bestFor: 'Design Portfolios, Trend Reports, Digital Art',
    previewUrl: '/themes/abstract-preview.png',
    styles: {
      mode: 'dark',
      primaryColor: '#FFFFFF',
      secondaryColor: '#FF61D2',
      accentColor: '#FE9090',
      backgroundColor: '#1E1535',
      textColor: 'rgba(255,255,255,0.85)',
      headingColor: '#FFFFFF',
      fontFamilyHeading: 'var(--font-inter)',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '32px',
      cardStyle: 'glass',
      spacingScale: 'spacious',
      animationPreset: 'scale',
      decorations: 'mesh-gradient',
      backgroundPattern: 'radial-gradient(at 40% 20%, hsla(28,100%,74%,1) 0px, transparent 50%), radial-gradient(at 80% 0%, hsla(189,100%,56%,1) 0px, transparent 50%), radial-gradient(at 0% 50%, hsla(355,100%,93%,1) 0px, transparent 50%), radial-gradient(at 80% 50%, hsla(340,100%,76%,1) 0px, transparent 50%), radial-gradient(at 0% 100%, hsla(22,100%,77%,1) 0px, transparent 50%), radial-gradient(at 80% 100%, hsla(242,100%,70%,1) 0px, transparent 50%), radial-gradient(at 0% 0%, hsla(343,100%,76%,1) 0px, transparent 50%)'
    }
  },
  'geometric-waves': {
    id: 'geometric-waves',
    name: 'Geometric Waves',
    family: 'Tech',
    description: 'Deep colors with modern geometric wave patterns, similar to cutting-edge tech presentations.',
    bestFor: 'Tech Startups, Data Storytelling, AI',
    previewUrl: '/themes/waves-preview.png',
    styles: {
      mode: 'dark',
      primaryColor: '#00D2FF',
      secondaryColor: '#3A7BD5',
      accentColor: '#00F0FF',
      backgroundColor: '#0F2027',
      textColor: '#E2E8F0',
      headingColor: '#FFFFFF',
      fontFamilyHeading: 'var(--font-inter)',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '16px',
      cardStyle: 'glass',
      spacingScale: 'normal',
      animationPreset: 'fade',
      decorations: 'geometric-waves',
      backgroundPattern: 'linear-gradient(to right, #203A43, #0F2027)'
    }
  },
  'chrome-drift': {
    id: 'chrome-drift',
    name: 'Chrome Drift',
    family: 'Y2K',
    description: 'Y2K aesthetics with a silver/chrome vibe, wide techy fonts, and thin wireframe borders.',
    bestFor: 'Fashion, Music, Edgy Tech, Web3',
    previewUrl: '/themes/chrome-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#1A1A1A',
      secondaryColor: '#E5E5E5',
      accentColor: '#808080',
      backgroundColor: '#F5F5F5',
      textColor: '#333333',
      headingColor: '#000000',
      fontFamilyHeading: '"Space Mono", monospace, var(--font-inter)',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '0px',
      cardStyle: 'border',
      spacingScale: 'spacious',
      animationPreset: 'slide',
      decorations: 'chrome-drift',
      backgroundPattern: 'linear-gradient(135deg, #e0e0e0 0%, #ffffff 50%, #e0e0e0 100%)'
    }
  },
  'modern-business': {
    id: 'modern-business',
    name: 'Modern Proposal',
    family: 'Corporate',
    description: 'Sleek, heavily styled geometric corporate theme with sharp angles and confident colors.',
    bestFor: 'Business Proposals, B2B Sales, Consulting',
    previewUrl: '/themes/business-preview.png',
    styles: {
      mode: 'light',
      primaryColor: '#D32F2F',
      secondaryColor: '#F5F5F5',
      accentColor: '#1976D2',
      backgroundColor: '#FFFFFF',
      textColor: '#424242',
      headingColor: '#212121',
      fontFamilyHeading: '"Arial Black", Impact, sans-serif',
      fontFamilyBody: 'var(--font-inter)',
      borderRadius: '0px',
      cardStyle: 'shadow',
      spacingScale: 'relaxed',
      animationPreset: 'slide',
      decorations: 'modern-shapes',
      backgroundPattern: '#F8F9FA'
    }
  }
};
