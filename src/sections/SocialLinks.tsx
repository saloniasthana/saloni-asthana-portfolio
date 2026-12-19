import { Code, Mail, ScrollText } from 'lucide-react';
import { profile } from '../data';
import { GitHubIcon, LinkedInIcon } from '../ui/icons';

export function SocialLinks({ resume = true, email = true }: { resume?: boolean; email?: boolean }) {
  const { links } = profile;
  return (
    <div className="flex flex-wrap gap-2">
      {resume && (
        <a className="btn btn-gold" href={profile.resume} download>
          <ScrollText size={16} aria-hidden="true" /> Résumé
        </a>
      )}
      {email && (
        <a className="btn" href={`mailto:${profile.email}`}>
          <Mail size={16} aria-hidden="true" /> Email
        </a>
      )}
      {links.linkedin && (
        <a className="btn" href={links.linkedin} target="_blank" rel="noreferrer">
          <LinkedInIcon /> LinkedIn
        </a>
      )}
      {links.github && (
        <a className="btn" href={links.github} target="_blank" rel="noreferrer">
          <GitHubIcon /> GitHub
        </a>
      )}
      {links.leetcode && (
        <a className="btn" href={links.leetcode} target="_blank" rel="noreferrer">
          <Code size={16} aria-hidden="true" /> LeetCode
        </a>
      )}
    </div>
  );
}
