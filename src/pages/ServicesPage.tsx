import { useSite } from '../context/SiteContext';
import { DigitalFineTunedServicesSection } from '../themes/animated-pro-view/DigitalFineTunedServicesSection';
import { ServicesPrismRainbowCanvas } from '../themes/animated-pro-view/ServicesPrismRainbowCanvas';

interface ServicesPageProps {
  onOpenEnquiry?: (topic?: string) => void;
  external3DStageActive?: boolean;
}

export function ServicesPage({
  onOpenEnquiry,
  external3DStageActive = false,
}: ServicesPageProps) {
  const { reducedMotion, navigate } = useSite();

  const handleEnquiry = (topic?: string) => {
    if (onOpenEnquiry) {
      onOpenEnquiry(topic);
      return;
    }
    navigate('/contact');
  };

  return (
    <div
      className={`relative min-h-screen w-full ${external3DStageActive ? 'bg-transparent' : 'bg-black'} text-white`}
    >
      {!external3DStageActive && (
        <div
          className="pointer-events-none fixed left-0 top-0 z-0 h-[100dvh] w-full overflow-hidden bg-black"
          aria-hidden="true"
        >
          <ServicesPrismRainbowCanvas reducedMotion={reducedMotion} />
        </div>
      )}
      <div className="relative z-10">
        <DigitalFineTunedServicesSection
          standalone
          reducedMotion={reducedMotion}
          onOpenEnquiry={handleEnquiry}
        />
      </div>
    </div>
  );
}

