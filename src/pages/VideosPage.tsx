import { CinematicSectionBackdrop } from '../components/CinematicSectionBackdrop';
import { VideoGalleryShowcase } from '../components/VideoGalleryShowcase';

export function VideosPage() {
  return (
    <div className="relative overflow-hidden min-h-[75vh]">
      <CinematicSectionBackdrop variant="videos" />
      <div className="relative z-10 w-full px-3 py-12 sm:px-6 lg:px-8 sm:py-16">
        <VideoGalleryShowcase />
      </div>
    </div>
  );
}
