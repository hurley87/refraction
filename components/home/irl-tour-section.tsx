'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, MapPin } from 'lucide-react';

import { WelcomeEllipse } from '@/components/shared/welcome-ellipse';
import { cn } from '@/lib/utils';
import { isOptimizableImageSrc } from '@/lib/images/optimizable-image';
import {
  parseCardDate,
  type HomepageFeaturedEventCard,
} from '@/lib/home/featured-event-cards';

const FALLBACK_POSTER_SRC = '/homepage/irl-tour-june.png';

const NEXT_EVENT_LABEL_CLASS =
  "font-['ABC_Monument_Grotesk_Semi-Mono_Unlicensed_Trial',sans-serif] text-[11px] font-medium uppercase leading-4 tracking-[0.44px] text-[#DBDBDB]";

const RIGHT_ARROW_PATH =
  'M14.0822 4L11.8239 6.28605L16 10.1453H2V13.8547H15.9812L11.8239 17.7139L14.0822 20L22 11.9846L14.0822 4Z';

const DESKTOP_CARD_MIN_WIDTH = 336.782;
const DESKTOP_CARD_GAP = 32;

interface IRLTourSectionProps {
  /** Featured events resolved on the server, soonest first. */
  featuredEvents?: HomepageFeaturedEventCard[];
}

type CarouselEvent = Omit<HomepageFeaturedEventCard, 'start' | 'end'> & {
  start: Date | null;
  end: Date | null;
};

const toCarouselEvent = (card: HomepageFeaturedEventCard): CarouselEvent => ({
  ...card,
  start: parseCardDate(card, card.start),
  end: parseCardDate(card, card.end),
});

const monthAbbr = (date: Date): string =>
  date.toLocaleString('en-US', { month: 'short' }).slice(0, 3).toUpperCase();

const twoDigitYear = (date: Date): string =>
  String(date.getFullYear()).slice(-2);

const formatDateChip = (date: Date | null): string => {
  if (!date) return 'DATE TBA';
  return `${monthAbbr(date)} ${date.getDate()}/${twoDigitYear(date)}`;
};

const isSameCalendarDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const formatEventDateChip = (start: Date | null, end: Date | null): string => {
  if (!start) return 'DATE TBA';
  if (!end || isSameCalendarDay(start, end)) return formatDateChip(start);

  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  if (sameMonth) {
    return `${monthAbbr(start)} ${start.getDate()}–${end.getDate()}/${twoDigitYear(end)}`;
  }
  if (sameYear) {
    return `${monthAbbr(start)} ${start.getDate()}–${monthAbbr(end)} ${end.getDate()}/${twoDigitYear(end)}`;
  }
  return `${formatDateChip(start)}–${formatDateChip(end)}`;
};

const getTicketPlatformLabel = (
  ticketsUrl: string,
  isManual: boolean
): string => {
  const url = ticketsUrl.toLowerCase();
  if (url.includes('ra.co') || url.includes('residentadvisor')) {
    return 'VIEW ON RA';
  }
  if (url.includes('dice.fm') || !isManual) {
    return 'VIEW ON DICE';
  }
  return 'VIEW';
};

function DiagonalArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden
    >
      <path
        d="M13.1862 2.81317V10.2468H11.2604L11.4205 6.48407L11.4362 6.10712L11.1696 6.37469L4.4469 13.1247L2.87268 11.5485L9.60803 4.80243L9.87561 4.53485L9.49768 4.55243L5.76721 4.72333V2.81317H13.1862Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.29358"
      />
    </svg>
  );
}

function RightArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path d={RIGHT_ARROW_PATH} fill="currentColor" />
    </svg>
  );
}

/** Desktop title-row link to the events page. */
function ViewAllEventsLink() {
  return (
    <Link
      href="/events"
      className="inline-flex h-5 shrink-0 items-center gap-2 border-b border-solid border-[#FFF]"
    >
      <span className="label-large whitespace-nowrap uppercase text-white">
        Explore Events
      </span>
      <RightArrowIcon className="h-4 w-4 shrink-0 text-white" />
    </Link>
  );
}

function EventPoster({
  event,
  className,
  sizes,
}: {
  event: CarouselEvent;
  className?: string;
  sizes: string;
}) {
  return (
    <div
      className={cn(
        'relative w-full self-stretch overflow-hidden bg-[#1a1a1a]',
        className
      )}
    >
      {event.poster ? (
        <Image
          src={event.poster}
          unoptimized={!isOptimizableImageSrc(event.poster)}
          alt={event.title}
          fill
          draggable={false}
          className="pointer-events-none object-cover"
          sizes={sizes}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Calendar className="size-8 text-[#DBDBDB]" aria-hidden />
        </div>
      )}
    </div>
  );
}

function EventCardDetails({ event }: { event: CarouselEvent }) {
  return (
    <div className="flex flex-col items-start gap-4 self-stretch pt-4">
      <span className={NEXT_EVENT_LABEL_CLASS}>NEXT EVENT</span>

      <h3 className="text-left text-white">{event.title}</h3>

      <div className="label-small flex w-full items-center justify-between gap-2 self-stretch text-[#DBDBDB]">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3 shrink-0" aria-hidden />
            {formatEventDateChip(event.start, event.end)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{event.location}</span>
          </span>
        </div>
        <span className="inline-flex h-4 shrink-0 items-center gap-[var(--sds-size-space-200)] border-b border-[#DBDBDB] whitespace-nowrap">
          {getTicketPlatformLabel(event.ticketsUrl, event.isManual)}
          <DiagonalArrowIcon className="size-[15px] shrink-0 text-[#DBDBDB]" />
        </span>
      </div>
    </div>
  );
}

/** Mobile featured hero — first homepage featured event, full width. */
function MobileFeaturedEventCard({ event }: { event: CarouselEvent }) {
  const ticketsHref = event.ticketsUrl.trim() || '/events';
  const isExternal = ticketsHref.startsWith('http');

  return (
    <Link
      href={ticketsHref}
      className="w-full"
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <EventPoster
        event={event}
        className="aspect-[4/5] w-full"
        sizes="393px"
      />
      <EventCardDetails event={event} />
    </Link>
  );
}

/** Mobile carousel item — matches city guides cover card sizing. */
function MobileEventCarouselItem({ event }: { event: CarouselEvent }) {
  const ticketsHref = event.ticketsUrl.trim() || '/events';
  const isExternal = ticketsHref.startsWith('http');

  return (
    <Link
      href={ticketsHref}
      className="flex w-[214px] shrink-0 snap-start flex-col gap-4"
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <EventPoster
        event={event}
        className="aspect-[3/4] w-[214px]"
        sizes="214px"
      />
      <span className="title4 text-left text-white">{event.title}</span>
      <span className="label-small inline-flex items-center gap-1 text-[#DBDBDB]">
        <Calendar className="size-3 shrink-0" aria-hidden />
        {formatEventDateChip(event.start, event.end)}
      </span>
    </Link>
  );
}

function EventCarouselCard({
  event,
  className,
  style,
  posterClassName = 'aspect-[4/5]',
}: {
  event: CarouselEvent;
  className?: string;
  style?: CSSProperties;
  posterClassName?: string;
}) {
  const ticketsHref = event.ticketsUrl.trim() || '/events';
  const isExternal = ticketsHref.startsWith('http');

  return (
    <Link
      href={ticketsHref}
      className={cn('flex min-w-0 flex-col', className)}
      style={style}
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <EventPoster
        event={event}
        className={posterClassName}
        sizes="(max-width: 1440px) 25vw, 360px"
      />
      <EventCardDetails event={event} />
    </Link>
  );
}

/** Mobile carousel row — swipeable featured events below the hero poster. */
function MobileEventsCarousel({ events }: { events: CarouselEvent[] }) {
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    dragged: false,
  });

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      dragged: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active) return;
    if (Math.abs(event.clientX - state.startX) > 6) {
      state.dragged = true;
    }
  };

  const resetDragState = () => {
    dragStateRef.current.active = false;
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.dragged) {
      event.preventDefault();
      event.stopPropagation();
      dragStateRef.current.dragged = false;
    }
  };

  return (
    <div
      className="flex w-full snap-x snap-mandatory items-stretch gap-[21px] overflow-x-auto pb-6 scrollbar-hide"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetDragState}
      onPointerLeave={resetDragState}
      onPointerCancel={resetDragState}
      onClickCapture={handleClickCapture}
    >
      {events.map((event) => (
        <MobileEventCarouselItem key={event.id} event={event} />
      ))}
    </div>
  );
}

/**
 * IRL Picks section — homepage featured events (DICE or manual), resolved on the server.
 * Falls back to static art when nothing is featured.
 */
export default function IRLTourSection({
  featuredEvents = [],
}: IRLTourSectionProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [carouselFillCount, setCarouselFillCount] = useState(4);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    const updateFillCount = () => {
      const width = el.clientWidth;
      const count = Math.max(
        1,
        Math.floor(
          (width + DESKTOP_CARD_GAP) /
            (DESKTOP_CARD_MIN_WIDTH + DESKTOP_CARD_GAP)
        )
      );
      setCarouselFillCount(count);
    };

    updateFillCount();
    const observer = new ResizeObserver(updateFillCount);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const carouselEvents = useMemo(
    () => featuredEvents.map(toCarouselEvent),
    [featuredEvents]
  );

  const mobileHeroEvent = carouselEvents[0] ?? null;
  const mobileCarouselEvents = carouselEvents.slice(1);

  const displayedCarouselEvents = carouselEvents.slice(0, carouselFillCount);

  // Size cards as if the row were full so one or two events keep the same width.
  const desktopCardBasis = `calc((100% - ${
    (carouselFillCount - 1) * DESKTOP_CARD_GAP
  }px) / ${carouselFillCount})`;

  return (
    <section className="relative w-full overflow-hidden bg-[#131313]">
      {/* Mobile layout — featured event + horizontal carousel */}
      <div className="mx-auto flex w-full max-w-[393px] flex-col items-center gap-8 px-4 pt-[128px] pb-16 xl:hidden">
        <div className="flex w-full max-w-[361px] flex-col items-start">
          <div className="mb-4 flex items-center gap-2">
            <WelcomeEllipse />
            <span className="title4 text-white">IRL Picks</span>
          </div>

          <h2 className="title1 text-left text-white">
            A curated global resource for the best clubs.
          </h2>
        </div>

        {mobileHeroEvent ? (
          <MobileFeaturedEventCard event={mobileHeroEvent} />
        ) : (
          <Link href="/events" className="relative block aspect-[3/4] w-full">
            <Image
              src={FALLBACK_POSTER_SRC}
              alt="IRL Tour poster"
              fill
              draggable={false}
              className="object-contain"
              sizes="393px"
            />
          </Link>
        )}

        {mobileCarouselEvents.length > 0 && (
          <MobileEventsCarousel events={mobileCarouselEvents} />
        )}

        <Link
          href="/events"
          className="inline-flex w-full max-w-[361px] shrink-0"
        >
          <button
            type="button"
            className="label-large flex h-[44px] w-full cursor-pointer items-center justify-between bg-[#ffffff] py-2 pr-2 pl-4 uppercase text-[#171717]"
          >
            <span className="whitespace-nowrap">Explore Events</span>
            <svg
              width={24}
              height={24}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
              aria-hidden
            >
              <path d={RIGHT_ARROW_PATH} fill="#171717" />
            </svg>
          </button>
        </Link>
      </div>

      {/* Desktop layout — title row + event carousel */}
      <div className="hidden w-full flex-col items-center gap-8 self-stretch px-[var(--sds-size-space-0)] py-[120px] xl:flex">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-16">
          <div className="flex items-end justify-between self-stretch">
            <div className="flex min-h-[95px] flex-col items-start">
              <div className="flex w-[363px] items-center gap-2">
                <WelcomeEllipse />
                <span className="title4 text-white">IRL Picks</span>
              </div>
              <div className="flex items-center gap-2 py-4">
                <h2 className="title1 text-left text-white">
                  A curated global resource for the best clubs.
                </h2>
              </div>
            </div>
            <ViewAllEventsLink />
          </div>

          <div
            ref={carouselRef}
            className="flex w-full items-start gap-8 self-stretch"
          >
            {displayedCarouselEvents.map((event) => (
              <EventCarouselCard
                key={event.id}
                event={event}
                className="shrink-0 grow-0"
                style={{ flexBasis: desktopCardBasis }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
