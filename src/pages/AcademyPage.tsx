import { useState } from 'react';
import { BookOpen, ExternalLink, GraduationCap, PlayCircle } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function AcademyPage() {
  const { config, navigate } = useSite();
  const a = config.academy;
  const [selectedId, setSelectedId] = useState(a.courses[0]?.id || '');

  const activeCourse = a.courses.find((c) => c.id === selectedId) || a.courses[0];
  const hasPlatform = Boolean(a.platformUrl && a.platformUrl.trim() !== '');
  const hasApp = Boolean(a.appUrl && a.appUrl.trim() !== '');

  return (
    <div className="w-full px-3 py-12 sm:px-6 lg:px-8 sm:py-16 space-y-16">
      {/* Header Split */}
      <div className="grid gap-10 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-widest text-cyan-300 uppercase">
            <GraduationCap className="h-4 w-4" />
            <span>Structured Market Education</span>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            {a.title}
          </h1>
          <p className="text-lg sm:text-xl font-medium text-slate-200">{a.subtitle}</p>
          <p className="text-base sm:text-lg leading-relaxed text-slate-300">{a.description}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            {hasPlatform && !a.comingSoon ? (
              <a
                href={a.platformUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-blue-500"
              >
                <span>Launch Academy Portal</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/videos')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <PlayCircle className="h-4 w-4" />
                <span>Watch Video Lectures</span>
              </button>
            )}

            {hasApp && !a.comingSoon ? (
              <a
                href={a.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-semibold text-white hover:border-cyan-400"
              >
                <span>Academy App</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/intelligence')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
              >
                <span>Interactive Chart Studio</span>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0A1328]">
          <img
            src={a.showcaseImageUrl}
            alt="Trade With Rose Academy"
            referrerPolicy="no-referrer"
            className="h-full min-h-[320px] w-full object-cover"
          />
        </div>
      </div>

      {/* Interactive Curriculum & Course Previews */}
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold tracking-widest text-cyan-300 uppercase">
            Curriculum Tracks
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            From Crypto Foundations to Liquidity, FVG & Order Blocks
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            {a.courses.map((course) => {
              const active = activeCourse?.id === course.id;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setSelectedId(course.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-400/60 bg-[#0F1C36]'
                      : 'border-slate-800 bg-[#0A1328]/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span className="text-cyan-300 font-medium">{course.level}</span>
                    <span>{course.duration}</span>
                  </div>
                  <div className="mt-1.5 font-display text-lg font-semibold text-white">
                    {course.title}
                  </div>
                </button>
              );
            })}
          </div>

          {activeCourse && (
            <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0A1328] p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <BookOpen className="h-4 w-4 text-cyan-300" />
                  <span>{activeCourse.level}</span>
                  <span>·</span>
                  <span>{activeCourse.duration}</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">{activeCourse.title}</h3>
                <p className="text-base leading-relaxed text-slate-300">
                  {activeCourse.summary}
                </p>

                <div className="pt-2">
                  <div className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
                    Topics Covered
                  </div>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {activeCourse.topics.map((topic, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-800 bg-[#050B18] px-4 py-3 text-sm sm:text-base text-slate-200"
                      >
                        {topic}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
                <span className="text-sm text-slate-400">
                  Pair these lessons with our interactive Trading Visualization Studio.
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/intelligence')}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Practice in Studio
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
