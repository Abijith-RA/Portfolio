import { ArrowUp, Mail, BookOpen, Award } from 'lucide-react';
import { GithubIcon, LinkedinIcon } from './Icons';

export default function Footer({ profile }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const socialLinks = [
    {
      key: 'email',
      url: profile?.email
        ? profile.email.startsWith('mailto:')
          ? profile.email
          : `mailto:${profile.email}`
        : null,
      label: 'Email',
      icon: <Mail size={16} />
    },
    {
      key: 'linkedin',
      url: profile?.linkedin || profile?.linkedin_url,
      label: 'LinkedIn',
      icon: <LinkedinIcon size={16} />
    },
    {
      key: 'github',
      url: profile?.github || profile?.github_url,
      label: 'GitHub',
      icon: <GithubIcon size={16} />
    },
    {
      key: 'kaggle',
      url: profile?.kaggle || profile?.kaggle_url,
      label: 'Kaggle',
      icon: <Award size={16} />
    },
    {
      key: 'scholar',
      url: profile?.scholar || profile?.scholar_url,
      label: 'Scholar',
      icon: <BookOpen size={16} />
    }
  ].filter((item) => item.url && String(item.url).trim() !== '');

  const nameToDisplay = profile?.name || 'ABIJITH R A';

  return (
    <footer id="contact" className="footer-wrapper">
      <div className="footer-content">
        <div className="footer-brand">
          <div className="brand-icon">
            <img
              src="/favicon.png?v=2"
              alt="AbijithRA Logo"
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '4px',
                objectFit: 'cover',
                filter: 'grayscale(100%) contrast(1.15)'
              }}
            />
          </div>
          <span className="brand-text">{nameToDisplay.toUpperCase()}</span>
        </div>

        <div className="footer-actions">
          {socialLinks.map((link) => (
            <a
              key={link.key}
              href={link.url}
              target={link.key === 'email' ? '_self' : '_blank'}
              rel="noopener noreferrer"
              className="footer-link-pill"
              aria-label={link.label}
            >
              {link.icon}
              <span>{link.label}</span>
            </a>
          ))}

          <button onClick={scrollToTop} className="btn-scroll-top" aria-label="Back to top" title="Back to top">
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}
