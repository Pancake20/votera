import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Heart } from 'lucide-react';
import FramedPhoto from './FramedPhoto.jsx';
import { number, shortNumber } from '../api.js';

export default function CandidateCard({ candidate, event, canVote }) {
  const reduceMotion = useReducedMotion();

  return (
    <Link to={`/kandidat/${candidate.slug || candidate.id}`}>
      <motion.article
        className="candidate-card"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <FramedPhoto
          className="candidate-photo-wrap"
          src={candidate.photo_url}
          frame={event?.frame_template_url}
          alt={candidate.name}
        >
        </FramedPhoto>
        <span className="candidate-number" aria-label={`Peringkat ${candidate.rank || '-'} berdasarkan jumlah vote`}>#{candidate.rank || '-'}</span>
        <div className="candidate-body">
          <h3>{candidate.name}</h3>
          <p>{candidate.bio || 'Dukung kandidat ini dan bantu mereka meraih juara.'}</p>
          <div className="candidate-stats">
            <span><Heart size={14} aria-hidden="true" /> <strong>{number(candidate.total_votes)}</strong> vote</span>
            <span className="chip">{shortNumber(candidate.total_gift_value)} gift</span>
          </div>
          <span className="btn btn-primary btn-sm btn-block">
            {canVote ? 'Dukung sekarang' : 'Lihat profil'} <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </div>
      </motion.article>
    </Link>
  );
}
