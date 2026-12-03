// Static brand & editorial images copied unchanged from the original Let's Talk Flowers site.
// Each has a WebP copy (same size and crop) for browsers that support it; the original file is the fallback.
// Product and category photos are NOT here — they always come from BigCommerce.

// 900x300 copies of the 2172x724 master (3x its largest on-screen size); originals kept in the repo.
import logoPng from '../assets/images/brand/lets-talk-flowers-logo-900.png';
import logoWebp from '../assets/images/brand/lets-talk-flowers-logo-900.webp';
import weddingHinduMandapJpg from '../assets/images/brand/wedding-hindu-mandap.jpg';
import weddingHinduMandapWebp from '../assets/images/brand/wedding-hindu-mandap.webp';
import weddingMuslimNikahJpg from '../assets/images/brand/wedding-muslim-nikah.jpg';
import weddingMuslimNikahWebp from '../assets/images/brand/wedding-muslim-nikah.webp';
import aboutAtelierStudioJpg from '../assets/images/brand/about-atelier-studio.jpg';
import aboutAtelierStudioWebp from '../assets/images/brand/about-atelier-studio.webp';
import bannerSympathyWhiteJpg from '../assets/images/brand/banner-sympathy-white.jpg';
import bannerSympathyWhiteWebp from '../assets/images/brand/banner-sympathy-white.webp';
import bridalBouquetJpg from '../assets/images/brand/editorial-bridal-bouquet.jpg';
import bridalBouquetWebp from '../assets/images/brand/editorial-bridal-bouquet.webp';
import orchidsJpg from '../assets/images/brand/editorial-orchids.jpg';
import orchidsWebp from '../assets/images/brand/editorial-orchids.webp';
import pinkBouquetJpg from '../assets/images/brand/editorial-pink-bouquet.jpg';
import pinkBouquetWebp from '../assets/images/brand/editorial-pink-bouquet.webp';
import blushBouquetJpg from '../assets/images/brand/editorial-blush-bouquet.jpg';
import blushBouquetWebp from '../assets/images/brand/editorial-blush-bouquet.webp';
import liliesRosesJpg from '../assets/images/brand/editorial-lilies-roses.jpg';
import liliesRosesWebp from '../assets/images/brand/editorial-lilies-roses.webp';
import amaryllisPng from '../assets/images/brand/editorial-amaryllis.png';
import amaryllisWebp from '../assets/images/brand/editorial-amaryllis.webp';
import { HERO_IMAGES } from './heroSlides.js';

/** { src: original file (fallback), webp: optimized copy } */
export const MEDIA = {
  logo: { src: logoPng, webp: logoWebp },
  weddingHinduMandap: { src: weddingHinduMandapJpg, webp: weddingHinduMandapWebp },
  weddingMuslimNikah: { src: weddingMuslimNikahJpg, webp: weddingMuslimNikahWebp },
  weddingEditorial: HERO_IMAGES.heroWeddingEditorial,
  aboutAtelierStudio: { src: aboutAtelierStudioJpg, webp: aboutAtelierStudioWebp },
  bannerSympathyWhite: { src: bannerSympathyWhiteJpg, webp: bannerSympathyWhiteWebp },
  // Editorial photography from the original site (used as page banners and bloom-guide pictures,
  // never as a product's or category's own photo).
  bridalBouquet: { src: bridalBouquetJpg, webp: bridalBouquetWebp },
  orchids: { src: orchidsJpg, webp: orchidsWebp },
  pinkBouquet: { src: pinkBouquetJpg, webp: pinkBouquetWebp },
  blushBouquet: { src: blushBouquetJpg, webp: blushBouquetWebp },
  liliesRoses: { src: liliesRosesJpg, webp: liliesRosesWebp },
  amaryllis: { src: amaryllisPng, webp: amaryllisWebp },
};
