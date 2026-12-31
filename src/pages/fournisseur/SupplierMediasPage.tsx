import React, { useCallback, useEffect, useState } from 'react';
import { ImagePlus, Loader2, Plus, Save, Trash2, Video, X } from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import {
  addBanniere,
  deleteBanniere,
  getBannieresFournisseur,
  getLogoFournisseur,
  setLogoUrl,
  updateBanniereVideo,
} from '../../services/medias';
import { Banniere } from '../../services/medias';
import { fournisseurService } from '../../services/fournisseur';
import { IMAGE_ACCEPT } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

export default function SupplierMediasPage() {
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const [logo, setLogo] = useState('');
  const [logoInitial, setLogoInitial] = useState('');
  const [bannieres, setBannieres] = useState<Banniere[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingLogo, setSavingLogo] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [nouvelleImage, setNouvelleImage] = useState('');
  const [nouvelleVideo, setNouvelleVideo] = useState('');

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const [logoData, bannieresData] = await Promise.all([
      getLogoFournisseur(fournisseur.id),
      getBannieresFournisseur(fournisseur.id),
    ]);
    setLogo(logoData || '');
    setLogoInitial(logoData || '');
    setBannieres(bannieresData);
    setLoading(false);
  }, [fournisseur]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const uploadFichier = async (fichier: File, type: 'image' | 'video') => {
    if (type === 'image') return fournisseurService.uploadImage(fichier, 'boutique');
    return fournisseurService.uploadVideo(fichier, 'boutique', 'boutique-videos');
  };

  const choisirLogo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    setUploading('logo');
    try {
      setLogo(await uploadFichier(fichier, 'image'));
    } catch (error: any) {
      notify(error.message || 'Envoi impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const enregistrerLogo = async () => {
    if (!fournisseur) return;
    setSavingLogo(true);
    try {
      await setLogoUrl(fournisseur.id, logo || null);
      setLogoInitial(logo);
      notify('Logo de la boutique mis à jour.');
    } catch (error: any) {
      notify(error.message || 'Enregistrement impossible.', 'error');
    } finally {
      setSavingLogo(false);
    }
  };

  const choisirNouvelleImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    setUploading('nouvelle-image');
    try {
      setNouvelleImage(await uploadFichier(fichier, 'image'));
    } catch (error: any) {
      notify(error.message || 'Envoi impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const choisirNouvelleVideo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    setUploading('nouvelle-video');
    try {
      setNouvelleVideo(await uploadFichier(fichier, 'video'));
    } catch (error: any) {
      notify(error.message || 'Envoi impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const ajouterBanniere = async () => {
    if (!fournisseur) return;
    if (!nouvelleImage && !nouvelleVideo) {
      notify('Ajoutez une image ou une vidéo.', 'error');
      return;
    }
    setUploading('ajout');
    try {
      await addBanniere(fournisseur.id, nouvelleImage || null, nouvelleVideo || null, null);
      setNouvelleImage('');
      setNouvelleVideo('');
      notify('Bannière ajoutée.');
      await charger();
    } catch (error: any) {
      notify(error.message || 'Ajout impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const majVideo = async (banniere: Banniere, url: string | null) => {
    setUploading(banniere.id);
    try {
      await updateBanniereVideo(banniere.id, url);
      await charger();
      notify('Vidéo mise à jour.');
    } catch (error: any) {
      notify(error.message || 'Mise à jour impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const supprimer = async (banniere: Banniere) => {
    if (!window.confirm('Supprimer cette bannière ?')) return;
    setUploading(banniere.id);
    try {
      await deleteBanniere(banniere.id);
      setBannieres((current) => current.filter((b) => b.id !== banniere.id));
      notify('Bannière supprimée.');
    } catch (error: any) {
      notify(error.message || 'Suppression impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  if (loading) {
    return (
      <div className="page-loader">
        <Loader2 className="spin" size={26} />
      </div>
    );
  }

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Identité visuelle"
        title="Médias de la boutique"
        subtitle="Logo et bannières affichés sur votre vitrine."
      />

      <div className="supplier-grid-2">
        <section className="supplier-card">
          <div className="supplier-card__head">
            <div>
              <h3>Logo</h3>
              <p>Affiché dans l’en-tête de la boutique.</p>
            </div>
          </div>
          <div className="supplier-upload">
            {logo ? (
              <div className="supplier-upload__preview">
                <img src={logo} alt="Logo" />
                <button type="button" className="supplier-upload__remove" onClick={() => setLogo('')}>
                  <X size={15} />
                </button>
              </div>
            ) : (
              <label className="supplier-upload__zone">
                {uploading === 'logo' ? <Loader2 className="spin" size={22} /> : <ImagePlus size={22} />}
                <span>Choisir un logo</span>
                <input type="file" accept={IMAGE_ACCEPT} onChange={choisirLogo} hidden />
              </label>
            )}
          </div>
          <button
            type="button"
            className="button button--primary"
            onClick={enregistrerLogo}
            disabled={savingLogo || logo === logoInitial}
          >
            {savingLogo ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
            Enregistrer le logo
          </button>
        </section>

        <section className="supplier-card">
          <div className="supplier-card__head">
            <div>
              <h3>Nouvelle bannière</h3>
              <p>Une image, une vidéo, ou les deux.</p>
            </div>
          </div>
          <div className="supplier-upload">
            {nouvelleImage ? (
              <div className="supplier-upload__preview">
                <img src={nouvelleImage} alt="" />
                <button type="button" className="supplier-upload__remove" onClick={() => setNouvelleImage('')}>
                  <X size={15} />
                </button>
              </div>
            ) : (
              <label className="supplier-upload__zone">
                {uploading === 'nouvelle-image' ? <Loader2 className="spin" size={20} /> : <ImagePlus size={20} />}
                <span>Image de bannière</span>
                <input type="file" accept={IMAGE_ACCEPT} onChange={choisirNouvelleImage} hidden />
              </label>
            )}
          </div>
          {nouvelleVideo ? (
            <div className="supplier-video">
              <video src={nouvelleVideo} controls />
              <button type="button" className="button button--outline" onClick={() => setNouvelleVideo('')}>
                <X size={15} /> Retirer
              </button>
            </div>
          ) : (
            <label className="supplier-upload__zone supplier-upload__zone--video">
              {uploading === 'nouvelle-video' ? <Loader2 className="spin" size={20} /> : <Video size={20} />}
              <span>Vidéo de bannière</span>
              <input type="file" accept="video/*" onChange={choisirNouvelleVideo} hidden />
            </label>
          )}
          <button
            type="button"
            className="button button--primary"
            onClick={ajouterBanniere}
            disabled={uploading === 'ajout' || (!nouvelleImage && !nouvelleVideo)}
          >
            {uploading === 'ajout' ? <Loader2 className="spin" size={16} /> : <Plus size={16} />}
            Ajouter la bannière
          </button>
        </section>
      </div>

      <section className="supplier-card">
        <div className="supplier-card__head">
          <div>
            <h3>Bannières</h3>
            <p>{bannieres.length} bannière(s) dans la boutique.</p>
          </div>
        </div>

        {bannieres.length === 0 ? (
          <p className="supplier-muted">Aucune bannière pour l’instant.</p>
        ) : (
          <div className="supplier-banners">
            {bannieres.map((banniere) => (
              <article key={banniere.id} className="supplier-banner">
                <div className="supplier-banner__media">
                  {banniere.video_url ? (
                    <video src={banniere.video_url} muted controls />
                  ) : banniere.image_url ? (
                    <img src={banniere.image_url} alt="" />
                  ) : (
                    <ImagePlus size={24} />
                  )}
                </div>
                <div className="supplier-banner__actions">
                  <label className="button button--outline">
                    {uploading === banniere.id ? (
                      <Loader2 className="spin" size={15} />
                    ) : (
                      <Video size={15} />
                    )}
                    Vidéo
                    <input
                      type="file"
                      accept="video/*"
                      hidden
                      onChange={async (event) => {
                        const fichier = event.target.files?.[0];
                        event.target.value = '';
                        if (!fichier) return;
                        setUploading(banniere.id);
                        try {
                          const url = await uploadFichier(fichier, 'video');
                          await majVideo(banniere, url);
                        } catch (error: any) {
                          notify(error.message || 'Envoi impossible.', 'error');
                          setUploading(null);
                        }
                      }}
                    />
                  </label>
                  {banniere.video_url ? (
                    <button
                      type="button"
                      className="button button--outline"
                      onClick={() => void majVideo(banniere, null)}
                    >
                      <X size={15} /> Vidéo
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="supplier-icon-btn supplier-icon-btn--danger"
                    onClick={() => void supprimer(banniere)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
