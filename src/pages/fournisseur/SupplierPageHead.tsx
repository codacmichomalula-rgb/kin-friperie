import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

type Props = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  back?: { to: string; label: string };
};

export default function SupplierPageHead({ eyebrow, title, subtitle, actions, back }: Props) {
  return (
    <div className="supplier-page__head">
      <div className="supplier-page__head-copy">
        {back ? (
          <Link to={back.to} className="supplier-link supplier-link--back">
            <ArrowLeft size={15} /> {back.label}
          </Link>
        ) : null}
        <span className="eyebrow eyebrow--plain">{eyebrow}</span>
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="supplier-page__head-actions">{actions}</div> : null}
    </div>
  );
}
