import { useState } from 'react';
import { Facebook, Instagram, Leaf, X, Mail, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ModalType = 'howItWorks' | 'forBusiness' | 'cities' | 'about' | 'contact' | 'terms' | 'privacy' | null;

interface FooterProps {
  onNavigate?: (view: 'discover' | 'past-orders' | 'business-dashboard' | 'business-profile' | 'partners') => void;
  onOpenContact?: () => void;
}

export default function Footer({ onNavigate, onOpenContact }: FooterProps) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);

  const getModalContent = () => {
    switch (activeModal) {
      case 'howItWorks': return {
        title: "Comment ça marche",
        content: (
          <div className="space-y-4">
            <p><strong className="text-medina">Forsa Okhra</strong> est une marketplace tunisienne multi-secteurs qui connecte les commerçants locaux avec des clients à la recherche de bons plans.</p>
            <p>Les commerçants publient leurs offres et produits. Les clients parcourent les boutiques, ajoutent au panier et commandent en quelques clics — en ligne ou en retrait sur place.</p>
            <p><strong className="text-medina">Secteurs disponibles :</strong> restauration, parfumerie, cosmétiques, mode, maison, animaux, artisanat et plus encore.</p>
            <p><strong className="text-medina">Notre objectif :</strong> soutenir le commerce local tunisien et offrir aux clients une expérience simple, accessible et variée.</p>
          </div>
        )
      };
      case 'forBusiness': return {
        title: "Pour les commerçants",
        content: (
          <div className="space-y-4">
            <p>Forsa Okhra est ouverte à tous les types de commerces : restaurants, parfumeries, boutiques de mode, épiceries, artisans, animaleries, et bien d'autres.</p>
            <p>En rejoignant la plateforme, vous bénéficiez d'une vitrine digitale, d'un système de commandes en ligne, d'un tableau de bord complet et d'une visibilité accrue auprès de milliers de clients tunisiens.</p>
            <p>L'inscription est simple, rapide et adaptée à tous les secteurs d'activité.</p>
          </div>
        )
      };
      case 'cities': return {
        title: "Villes disponibles",
        content: (
          <div className="space-y-4">
            <p>Forsa Okhra est disponible dans plusieurs villes tunisiennes, avec un réseau de commerçants en pleine croissance.</p>
            <p>Nous nous développons progressivement à travers tout le pays pour offrir à chaque région l'accès à une marketplace locale de qualité.</p>
          </div>
        )
      };
      case 'about': return {
        title: "À propos de Forsa Okhra",
        content: (
          <div className="space-y-4">
            <p>Forsa Okhra est une marketplace tunisienne qui met en relation commerçants locaux et clients à travers une plateforme simple, moderne et accessible.</p>
            <p>Notre mission : valoriser le commerce de proximité, diversifier l'offre disponible en ligne et offrir une expérience d'achat locale de qualité dans tous les secteurs.</p>
            <p>Nous croyons en un modèle gagnant-gagnant : les commerçants développent leur activité, les clients trouvent ce qu'ils cherchent, et l'économie locale en bénéficie.</p>
          </div>
        )
      };
      case 'contact': return {
        title: "Nous contacter",
        content: (
          <div className="space-y-6">
            <p>Vous avez une question ou souhaitez rejoindre notre réseau ? N'hésitez pas à nous contacter :</p>
            <div className="space-y-4">
              <div className="flex items-center p-4 bg-jasmin rounded-xl border border-medina/10">
                <div className="w-10 h-10 rounded-full bg-tunis-red/10 flex items-center justify-center mr-4 shrink-0">
                  <Mail className="w-5 h-5 text-tunis-red" />
                </div>
                <div>
                  <p className="text-sm text-medina/60">Email</p>
                  <a href="mailto:contact.forsaokhra@gmail.com" className="font-medium text-medina hover:text-tunis-red transition-colors">contact.forsaokhra@gmail.com</a>
                </div>
              </div>
              <div className="flex items-center p-4 bg-jasmin rounded-xl border border-medina/10">
                <div className="w-10 h-10 rounded-full bg-olive/10 flex items-center justify-center mr-4 shrink-0">
                  <Phone className="w-5 h-5 text-olive" />
                </div>
                <div>
                  <p className="text-sm text-medina/60">Téléphone / WhatsApp</p>
                  <a href="tel:+21655000000" className="font-medium text-medina hover:text-olive transition-colors">+216 95 437 067</a>
                </div>
              </div>
            </div>
          </div>
        )
      };
      case 'terms': return {
        title: "Conditions d'utilisation",
        content: (
          <div className="space-y-4">
            <p>En utilisant Forsa Okhra, vous acceptez les présentes conditions :</p>
            <p><strong>1. Rôle de la plateforme</strong></p>
            <p>Forsa Okhra est une marketplace qui met en relation des commerçants locaux (restaurants, boutiques, artisans, pharmacies, etc.) et des clients souhaitant découvrir et commander leurs produits et services.</p>
            <p>La plateforme facilite la mise en relation mais chaque commerçant reste seul responsable de la qualité, de la conformité et de la livraison de ses produits.</p>
            <p><strong>2. Commandes et réservations</strong></p>
            <p>Les offres publiées sont soumises à la disponibilité des stocks. Certaines commandes sont récupérables en boutique, d'autres peuvent être livrées selon les options proposées par le commerçant.</p>
            <p>Toute commande confirmée ne peut être modifiée ou remboursée que selon les conditions définies par le commerçant concerné.</p>
            <p><strong>3. Compte utilisateur</strong></p>
            <p>Les informations fournies doivent être exactes. L'utilisateur est responsable de la confidentialité de son compte et de ses accès.</p>
            <p><strong>4. Comportement attendu</strong></p>
            <p>L'utilisateur s'engage à respecter les conditions des commerçants (horaires, modes de retrait, etc.) et à adopter un comportement respectueux.</p>
            <p><strong>5. Modification du service</strong></p>
            <p>Forsa Okhra peut mettre à jour ses fonctionnalités, son offre ou ses conditions à tout moment, dans l'intérêt de ses utilisateurs et partenaires.</p>
          </div>
        )
      };
      case 'privacy': return {
        title: "Politique de confidentialité",
        content: (
          <div className="space-y-4">
            <p>
              <strong className="font-semibold">Forsa Okhra respecte la vie privée de ses utilisateurs.</strong><br/>
              Voici les données que nous collectons et comment nous les utilisons.
            </p>

            <div className="space-y-2">
              <p className="font-semibold text-gray-800">🔐 Données collectées</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Nom, prénom et numéro de téléphone</li>
                <li>Mot de passe chiffré</li>
                <li>Historique des commandes et réservations</li>
                <li>Commerçants favoris</li>
                <li>Localisation et informations des commerçants partenaires</li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-gray-800">🎯 Pourquoi nous les collectons</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Créer et gérer votre compte</li>
                <li>Afficher les offres et produits disponibles</li>
                <li>Traiter vos commandes et réservations</li>
                <li>Sécuriser l'accès au service</li>
                <li>Améliorer votre expérience sur la plateforme</li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-gray-800">🛡️ Sécurité et confidentialité</p>
              <p>
                Toutes les données sont protégées. Aucune information personnelle n'est vendue ou
                partagée à des tiers, sauf nécessité stricte pour le bon fonctionnement du service.
              </p>
            </div>
          </div>
        )
      };
      default: return { title: "", content: null };
    }
  };

  const modalData = getModalContent();

  const handlePartnersClick = () => {
    if (onNavigate) {
      onNavigate('partners');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <footer className="bg-medina text-jasmin/80 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-tunis-red rounded-full flex items-center justify-center text-jasmin shadow-sm">
                  <Leaf className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-2xl text-jasmin tracking-tight">
                  Forsa Okhra
                </span>
              </div>
              <p className="text-sm max-w-sm leading-relaxed mb-6">
                La marketplace tunisienne qui connecte les commerçants locaux avec leurs clients. Découvrez restaurants, boutiques, artisans et bien plus — tout en un seul endroit.
              </p>
              <div className="flex space-x-4">
                <a href="https://www.facebook.com/profile.php?id=61590303397041"
                  target="_blank" rel="noopener noreferrer"
                  className="text-jasmin/60 hover:text-tunis-red transition-colors" title="Facebook">
                  <Facebook className="w-5 h-5" />
                </a>
                <a href="https://www.instagram.com/forsa__okhra"
                  target="_blank" rel="noopener noreferrer"
                  className="text-jasmin/60 hover:text-tunis-red transition-colors" title="Instagram">
                  <Instagram className="w-5 h-5" />
                </a>
                {/* TikTok — pas d'icône dans lucide-react, on utilise un SVG inline */}
                <a href="https://www.tiktok.com/@forsaokhra.com"
                  target="_blank" rel="noopener noreferrer"
                  className="text-jasmin/60 hover:text-tunis-red transition-colors" title="TikTok">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.32 6.32 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.79 1.53V6.78a4.85 4.85 0 01-1.02-.09z"/>
                  </svg>
                </a>
              </div>
            </div>
            
            <div>
              <h4 className="font-display font-bold text-lg text-jasmin mb-4">La plateforme</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <button onClick={() => setActiveModal('howItWorks')} className="hover:text-tunis-red transition-colors text-left">
                    Comment ça marche
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveModal('forBusiness')} className="hover:text-tunis-red transition-colors text-left">
                    Rejoindre en tant que commerçant
                  </button>
                </li>
<li>
                  <button onClick={() => setActiveModal('about')} className="hover:text-tunis-red transition-colors text-left">
                    À propos de Forsa Okhra
                  </button>
                </li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-display font-bold text-lg text-jasmin mb-4">Support</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <button onClick={() => onOpenContact ? onOpenContact() : setActiveModal('contact')} className="hover:text-tunis-red transition-colors text-left">
                    Nous contacter
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveModal('terms')} className="hover:text-tunis-red transition-colors text-left">
                    Conditions d'utilisation
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveModal('privacy')} className="hover:text-tunis-red transition-colors text-left">
                    Politique de confidentialité
                  </button>
                </li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-jasmin/10 pt-8 text-sm text-center md:text-left flex flex-col md:flex-row justify-between items-center">
            <p>&copy; {new Date().getFullYear()} Forsa Okhra. Tous droits réservés.</p>
            <p className="mt-2 md:mt-0 flex items-center">
              Fait avec <span className="text-tunis-red mx-1">♥</span> en Tunisie
            </p>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="fixed inset-0 bg-medina/60 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: 50, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 50, opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-sand rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-medina/10 bg-jasmin">
                <h2 className="text-2xl font-display font-bold text-medina">
                  {modalData.title}
                </h2>
                <button 
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 bg-medina/5 hover:bg-medina/10 rounded-full flex items-center justify-center text-medina transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto text-medina/80 leading-relaxed">
                {modalData.content}
              </div>
              
              <div className="p-6 pt-0 bg-jasmin mt-auto">
                <button 
                  onClick={() => setActiveModal(null)}
                  className="w-full bg-tunis-red hover:bg-tunis-red-dark text-jasmin py-3 rounded-xl font-bold transition-colors shadow-md shadow-tunis-red/20"
                >
                  J'ai compris
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
