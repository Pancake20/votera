import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import FramedPhoto from './FramedPhoto.jsx';
import { number } from '../api.js';

function Trend({ change }) {
  const delta = Number(change) || 0;
  if (delta > 0) {
    return (
      <span className="trend trend-up" aria-label={`Naik ${number(delta)} peringkat dalam 7 hari`}>
        <ArrowUp size={15} aria-hidden="true" />
        <span aria-hidden="true">{number(delta)}</span>
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="trend trend-down" aria-label={`Turun ${number(-delta)} peringkat dalam 7 hari`}>
        <ArrowDown size={15} aria-hidden="true" />
        <span aria-hidden="true">{number(-delta)}</span>
      </span>
    );
  }
  return <span className="trend trend-flat" aria-label="Peringkat tetap"><Minus size={15} aria-hidden="true" /></span>;
}

export default function CandidateList({ candidates = [], canVote }) {
  return (
    <ol className="candidate-list">
      {candidates.map((candidate) => (
        <li key={candidate.id}>
          <Link to={`/kandidat/${candidate.slug || candidate.id}`} className="candidate-row">
            <span className="candidate-row-rank">#{candidate.rank || '-'}</span>
            <FramedPhoto
              className="candidate-row-photo"
              src={candidate.photo_url}
              frame={null}
              alt={candidate.name}
            />
            <span className="candidate-row-name">
              <strong>{candidate.name}</strong>
              <small>
                No. {String(candidate.candidate_number).padStart(2, '0')} · {canVote ? 'Berlangsung' : 'Selesai'}
              </small>
            </span>
            <span className="candidate-row-votes">
              <strong>{number(candidate.total_votes)}</strong>
              <small>vote</small>
            </span>
            <Trend change={candidate.rank_change} />
          </Link>
        </li>
      ))}
    </ol>
  );
}
