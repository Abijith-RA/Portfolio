import { ArrowUp, ArrowUpRight, Mail, BookOpen, Award } from 'lucide-react';
import { GithubIcon, LinkedinIcon } from './Icons';

export default function Footer({ profile, showHorizon = false }) {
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
      icon: <Mail size={15} />
    },
    {
      key: 'linkedin',
      url: profile?.linkedin || profile?.linkedin_url,
      label: 'LinkedIn',
      icon: <LinkedinIcon size={15} />
    },
    {
      key: 'github',
      url: profile?.github || profile?.github_url,
      label: 'GitHub',
      icon: <GithubIcon size={15} />
    },
    {
      key: 'kaggle',
      url: profile?.kaggle || profile?.kaggle_url,
      label: 'Kaggle',
      icon: <Award size={15} />
    },
    {
      key: 'scholar',
      url: profile?.scholar || profile?.scholar_url,
      label: 'Scholar',
      icon: <BookOpen size={15} />
    }
  ].filter((item) => item.url && String(item.url).trim() !== '');

  const nameToDisplay = (profile?.name || 'ABIJITH R A').toUpperCase();
  const emailItem = socialLinks.find((item) => item.key === 'email');

  return (
    <footer id="contact" className={`footer-wrapper ${showHorizon ? 'has-horizon' : ''}`}>
      {showHorizon && (
        <div className="footer-horizon-band">
          <div className="footer-horizon-watermark" aria-hidden="true">
            {nameToDisplay}
          </div>

          <div className="footer-horizon-foreground">
            <span className="footer-horizon-eyebrow">OPEN TO AI / ML INTERNSHIPS</span>
            <h2 className="footer-horizon-heading">Let&apos;s build something intelligent.</h2>

            <div className="footer-horizon-cta-row">
              {emailItem && (
                <a href={emailItem.url} className="footer-horizon-primary">
                  <Mail size={14} />
                  <span>Email Me</span>
                  <ArrowUpRight size={13} />
                </a>
              )}
              {socialLinks
                .filter((item) => item.key !== 'email')
                .map((link) => (
                  <a
                    key={link.key}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link-pill"
                    aria-label={link.label}
                  >
                    {link.icon}
                    <span>{link.label}</span>
                  </a>
                ))}
            </div>
          </div>
        </div>
      )}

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
          <span className="brand-text">{nameToDisplay}</span>
          {profile?.location && (
            <span className="footer-location-dot" aria-hidden="true">
              · {profile.location}
            </span>
          )}
        </div>

        <div className="footer-actions">
          {!showHorizon &&
            socialLinks.map((link) => (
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

          <button
            type="button"
            onClick={scrollToTop}
            className="btn-scroll-top"
            aria-label="Back to top"
            title="Back to top"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}
