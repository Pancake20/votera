import FramedPhoto from './FramedPhoto.jsx';

export default function CandidateGrid({ candidates = [], canVote, onSelect }) {
  return (
    <div className="candidate-pick-grid">
      {candidates.map((candidate) => (
        <button
          type="button"
          key={candidate.id}
          className="candidate-pick-card"
          onClick={() => onSelect(candidate)}
          aria-label={`${canVote ? 'Dukung' : 'Lihat profil'} ${candidate.name}`}
        >
          <FramedPhoto
            className="candidate-pick-photo"
            src={candidate.photo_url}
            frame={null}
            alt={candidate.name}
          />
          <strong className="candidate-pick-name">{candidate.name}</strong>
        </button>
      ))}
    </div>
  );
}
