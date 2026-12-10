import React from 'react';
import { guideArticles } from '../content/guideData';
import { BookOpenIcon } from './icons';

const ArticlesSection: React.FC = () => (
  <section className="guide-section" id="guide-section" aria-labelledby="guide-title">
    <h2 id="guide-title">Guide per organizzare la serata</h2>
    <div className="guide-list">
      {guideArticles.map(article => (
        <details key={article.id} name="guide-article" className="paper-disclosure">
          <summary>
            <BookOpenIcon aria-hidden="true" />
            <span>{article.title}</span>
            <svg className="chevron" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </summary>
          <div className="disclosure-body article-body">
            <p className="muted">{article.readingTime} di lettura</p>
            <p><strong>{article.summary}</strong></p>
            {article.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
        </details>
      ))}
    </div>
  </section>
);

export default ArticlesSection;
