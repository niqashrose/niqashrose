import { Bell } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { CinematicSectionBackdrop, ScrollReveal } from '../components/CinematicSectionBackdrop';
import { SocialChannelGrid } from '../components/SocialBrandIcons';

export function CommunityPage() {
  const { config, announcements, navigate } = useSite();

  return (
    <div className="relative overflow-hidden">
      <CinematicSectionBackdrop variant="social" />
      <div className="relative z-10 w-full px-3.5 py-6 sm:px-6 lg:px-8 sm:py-16 space-y-6 sm:space-y-14">
        <ScrollReveal>
          <div className="max-w-5xl space-y-2 sm:space-y-3">
            <p className="text-xs sm:text-sm font-semibold tracking-widest text-sky-300 uppercase">
              Global Social Media Hub
            </p>
            <h1 className="font-display text-3xl font-bold sm:text-5xl lg:text-[3.25rem]">
              <span className="twr-text-gradient">
                Connect Across Our Verified International Channels
              </span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-lg">
              {config.about.communitySummary} Only verified administrator-configured links open official destinations to protect visitors from impersonation channels.
            </p>
          </div>
        </ScrollReveal>

        <SocialChannelGrid showDescription />

        {/* Announcements Feed */}
        <ScrollReveal delay={0.1}>
          <div className="rounded-xl sm:rounded-2xl border border-cyan-500/25 bg-[#071129]/85 p-3.5 sm:p-8 space-y-3.5 sm:space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-sky-300" />
                <h2 className="font-display text-2xl font-bold text-white">Official Announcements</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="text-sm font-semibold text-cyan-300 hover:underline cursor-pointer"
              >
                Contact Team →
              </button>
            </div>

            {announcements.length === 0 ? (
              <p className="text-base text-slate-400">
                No active announcements at this moment. Check back soon for product releases and live briefings.
              </p>
            ) : (
              <div className="divide-y divide-slate-800">
                {announcements.map((ann) => (
                  <div key={ann.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="text-sm font-medium text-sky-300">{ann.category}</div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-white">{ann.title}</h3>
                    <p className="mt-1.5 text-base text-slate-300 leading-relaxed">{ann.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
