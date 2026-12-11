import { Link } from 'react-router-dom';
import {
  MapPin,
  IndianRupee,
  Clock,
  Building2,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Zap,
} from 'lucide-react';
import Badge from './Badge';

export default function JobCard({ job, onQuickApply, showApply = true }) {
  const hasRecommendationData =
    typeof job.matchPercentage === 'number' && job.matchPercentage > 0;

  const trimmedApplyUrl = typeof job.applyUrl === 'string' ? job.applyUrl.trim() : '';
  const isExternalApply =
    String(job.applicationMode || '').toUpperCase() === 'EXTERNAL_LINK' &&
    Boolean(trimmedApplyUrl);

  return (
    <article className="card-interactive p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              to={`/jobs/${job.id}`}
              className="text-lg font-semibold text-stone-900 hover:text-teal-700 transition-colors"
            >
              {job.title}
            </Link>
            <div className="flex items-center gap-1.5 text-sm text-stone-600 mt-1">
              <Building2 className="w-4 h-4 text-stone-400 shrink-0" />
              <span>{job.company}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
            {hasRecommendationData && (
              <Badge variant="emerald">
                <Sparkles className="w-3 h-3" />
                {Math.round(job.matchPercentage)}% Match
              </Badge>
            )}
            {job.jobType && <Badge variant="teal">{job.jobType.replace('_', ' ')}</Badge>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-600">
          {job.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-stone-400" />
              {job.location}
            </span>
          )}
          {job.salary && (
            <span className="inline-flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-stone-400" />
              {job.salary}
            </span>
          )}
          {job.createdAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-stone-400" />
              {new Date(job.createdAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <p className="text-sm text-stone-600 line-clamp-2">{job.description}</p>

        {Array.isArray(job.requirements) && job.requirements.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {job.requirements.map((skill, idx) => {
              const isMatched = job.matchedSkills?.some(
                (m) => m.toLowerCase() === skill.toLowerCase()
              );
              return (
                <Badge key={`${skill}-${idx}`} variant={isMatched ? 'emerald' : 'neutral'}>
                  {skill}
                </Badge>
              );
            })}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
        <Link
          to={`/jobs/${job.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          View Details
          <ArrowRight className="w-4 h-4" />
        </Link>

        {showApply &&
          (isExternalApply ? (
            <a
              href={trimmedApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary min-h-9! px-3.5! inline-flex items-center gap-1.5"
            >
              Apply
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            onQuickApply && (
              <button
                type="button"
                onClick={() => onQuickApply(job)}
                className="btn-primary min-h-9! px-3.5! inline-flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                Quick Apply
              </button>
            )
          ))}
      </div>
    </article>
  );
}