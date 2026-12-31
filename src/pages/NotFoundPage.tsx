import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="page-pad">
      <div className="container empty-state not-found">
        <span className="not-found__code">404</span>
        <h1>Cette page n’existe pas</h1>
        <p>Le lien est peut-être incorrect ou la page a été déplacée.</p>
        <div className="modal-actions">
          <Link to="/" className="button button--primary"><Home size={17} /> Retour à l’accueil</Link>
          <Link to="/catalogue" className="button button--outline">Voir le catalogue <ArrowRight size={17} /></Link>
        </div>
      </div>
    </div>
  );
}
