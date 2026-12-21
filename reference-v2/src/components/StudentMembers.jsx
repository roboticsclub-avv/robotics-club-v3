'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import styles from './StudentMembers.module.css';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const bgTilePath = `${basePath}/media/tile.background.PNG`;

const getImageUrl = (url) => {
  if (!url) return `${basePath}/media/placeholder.jpg`;
  if (url.startsWith('/')) return `${basePath}${url}`;
  return url;
};

const normalizeMember = (member) => ({
  ...member,
  name: member.name || 'Robotics Club Member',
  role: member.role || 'STUDENT MEMBER',
  quote: member.quote || '',
  bio: member.bio || '',
  image: getImageUrl(member.image_url),
  interests: (member.research || '')
    .split(',')
    .map((interest) => interest.trim())
    .filter(Boolean),
});

export default function StudentMembers() {
  const [selectedMember, setSelectedMember] = useState(null);
  const [teamData, setTeamData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    let isActive = true;
    const fetchMembers = async () => {
      try {
        const { data, error } = await supabase
          .from('core_team')
          .select('id, name, role, quote, bio, research, image_url, display_order')
          .eq('type', 'member')
          .order('display_order', { ascending: true })
          .order('name', { ascending: true });

        if (!isActive) return;

        if (error) throw error;
        setTeamData((data || []).map(normalizeMember));
      } catch (error) {
        if (!isActive) return;
        console.error('Failed to load student members:', error);
        setLoadError('Student member profiles are unavailable right now.');
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchMembers();
    return () => {
      isActive = false;
    };
  }, []);

  /* Lock scroll when modal is open */
  useEffect(() => {
    if (selectedMember) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedMember]);

  /* Escape key closes modal */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    if (selectedMember) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMember]);

  return (
    <>
      <section className={styles.container} id="student-members">
        <h2 className={styles.sectionTitle}>STUDENT MEMBERS</h2>

        <div className={styles.grid}>
          {loading ? (
            <p role="status">Loading student members...</p>
          ) : loadError ? (
            <p role="status">{loadError}</p>
          ) : teamData.length === 0 ? (
            <p>No student members have been added to the core team directory yet.</p>
          ) : teamData.map((member) => (
            <div
              key={member.id}
              className={styles.devLifeCard}
              onClick={() => setSelectedMember(member)}
            >
              <div className={styles.cardInner}>
                {/* 1. Revealed Text + View Button */}
                <div className={styles.cardText}>
                  <h2 className={styles.cyberGlowText}>{member.name}</h2>
                  <h2 className={styles.purpleText}>{member.role}</h2>
                  {member.quote && <p>&ldquo;{member.quote}&rdquo;</p>}

                  <button
                    className={styles.viewBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedMember(member);
                    }}
                  >
                    <span>VIEW PROFILE</span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M5 12H19M19 12L13 6M19 12L13 18"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>

                {/* 2. Clean Background Image */}
                <div className={styles.cardBg}>
                  <img
                    src={bgTilePath}
                    alt="Club Background"
                    className={styles.cardBgImage}
                  />
                  <div className={styles.darkOverlay}></div>
                </div>

                {/* 3. Pop-Out Cutout */}
                <img
                  src={member.image}
                  alt={`${member.name} Cutout`}
                  className={`${styles.cardCutout} ${member.name.toUpperCase() === 'SHASHWAT MISHRA' ? styles.presidentCutout : ''}`}
                />
              </div>

              {/* Static Domain Title below card */}
              <h3 className={styles.domainTitle}>{member.role}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* Profile Modal */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {selectedMember && (
              <motion.div
                className={styles.modalOverlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                onClick={() => setSelectedMember(null)}
              >
                <motion.div
                  className={styles.modalContent}
                  initial={{ scale: 0.92, y: 30, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.92, y: 30, opacity: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Left Side: Photo */}
                  <div className={styles.modalLeft}>
                    <img
                      src={selectedMember.image}
                      alt={selectedMember.name}
                    />
                  </div>

                  {/* Right Side: Info */}
                  <div className={styles.modalRight}>
                    <button
                      className={styles.closeBtn}
                      onClick={() => setSelectedMember(null)}
                      aria-label="Close modal"
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>

                    <h2 className={styles.modalName}>{selectedMember.name}</h2>
                    <h3 className={styles.modalRole}>{selectedMember.role}</h3>

                    {selectedMember.quote && (
                      <div className={styles.modalQuote}>&ldquo;{selectedMember.quote}&rdquo;</div>
                    )}

                    {selectedMember.bio && (
                      <>
                        <h4 className={styles.modalSectionTitle}>BIO</h4>
                        <p className={styles.modalDesc}>{selectedMember.bio}</p>
                      </>
                    )}

                    {selectedMember.interests.length > 0 && (
                      <>
                        <h4 className={styles.modalSectionTitle}>RESEARCH INTERESTS</h4>
                        <div className={styles.modalTags}>
                          {selectedMember.interests.map((interest, idx) => (
                            <span key={idx} className={styles.tag}>
                              {interest}
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
