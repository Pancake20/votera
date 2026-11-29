import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, Crown, Heart, Users } from 'lucide-react';
import { dateLabel, number, shortNumber } from '../api.js';
import { assetUrl } from '../lib/assets.js';

export default function EventCard({ event }) {
  const ongoing = event.status === 'ongoing';
  const reduceMotion = useReducedMotion();
  const maxVotes = Math.max(1, ...(event.top_candidate ? [event.top_candidate.total_votes] : [1]));

  return (
    <Link to={`/event/${event.slug || event.id}`}>
      <motion.article
        className="event-card"
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <div className="event-card-media">
          <img
            src={assetUrl(event.cover_image_url || '/frames/sparkle.svg')}
            alt=""
            width="1400"
            height="800"
            loading="lazy"
            onError={(e) => { e.currentTarget.src = assetUrl('/frames/sparkle.svg'); }}
          />
          <div className="event-card-badges">
            <span className={`chip ${ongoing ? 'chip-live' : 'chip-done'}`}>
              {ongoing && <span className="live-dot" aria-hidden="true" />}
              {ongoing ? 'Berlangsung' : 'Selesai'}
            </span>
            {ongoing && <span className="chip chip-hot">🔥 {shortNumber(event.total_votes)} suara</span>}
          </div>
        </div>
        <div className="event-card-body">
          <h3>{event.title}</h3>
          <div className="event-org">
            <img src={event.organizer_logo_url} alt="" width="26" height="26" loading="lazy" />
            <span>{event.organizer_name}</span>
          </div>
          <div className="event-meta">
            <span><CalendarDays size={14} aria-hidden="true" /> {dateLabel(event.end_date)}</span>
            <span><Users size={14} aria-hidden="true" /> {number(event.candidate_count)} kandidat</span>
            <span><Heart size={14} aria-hidden="true" /> {number(event.supporters)} pendukung</span>
          </div>
          {ongoing && (
            <>
              <div className="progress" aria-label={`Vote tertinggi ${number(maxVotes)}`}>
                <span style={{ width: '100%' }} />
              </div>
              <div className="event-card-footer">
                <span>Paling banyak: {event.top_candidate?.name || '-'}</span>
                <strong>{number(event.top_candidate?.total_votes || 0)}</strong>
              </div>
            </>
          )}
          {!ongoing && event.top_candidate && (
            <div className="event-card-footer">
              <span><Crown size={14} aria-hidden="true" /> Pemenang</span>
              <strong>{event.top_candidate.name}</strong>
            </div>
          )}
        </div>
      </motion.article>
    </Link>
  );
}
