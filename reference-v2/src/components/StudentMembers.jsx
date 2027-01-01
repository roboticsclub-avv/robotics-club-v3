'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import styles from './StudentMembers.module.css';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const teamData = [
  {
    id: 'shashwat',
    name: 'SHASHWAT MISHRA',
    role: 'PRESIDENT',
    quote: '"Innovation distinguishes between a leader and a follower."',
    bio: 'Shashwat is a visionary leader with a passion for robotics and AI. He has led multiple successful projects and is dedicated to fostering a culture of innovation within the club.',
    interests: ['Autonomous Navigation', 'Defence Robotics', 'Artificial Intelligence in Robotics'],
    image: '/media/SHASHWAT MISHRA.png',
  },
  {
    id: 'geetha',
    name: 'GEETHA AKSHAYA',
    role: 'VICE PRESIDENT',
    quote: '"Execution is everything."',
    bio: 'Geetha Akshaya is known for her execution skills and operational excellence. She ensures that all club activities run smoothly and efficiently.',
    interests: ['Mechanical Design', 'Kinematics', 'Rapid Prototyping'],
    image: '/media/GEETHA AKSHAYA.png',
  },
  {
    id: 'sahith',
    name: 'VENKATA SAHITH',
    role: 'GENERAL SECRETARY',
    quote: '"Building impactful tech solutions and pushing technical limits."',
    bio: 'Venkata Sahith is passionate about building impactful tech solutions, managing club operations, and driving technically innovative initiatives.',
    interests: ['Full-stack Development', 'AI Platforms', 'Competitive Programming'],
    image: '/media/VENKATA SAHITH.png',
  },
  /* Temporarily removed cards:
  {
    id: 'rithvik',
    name: 'C RITHVIK BHASKAR',
    role: 'STUDENT MENTOR',
    quote: '"Sharing knowledge is the key to growth."',
    bio: 'AI-focused technologist passionate about impactful innovation. Combines leadership with strong execution to deliver real-world solutions. Driven to inspire teams and shape a smarter future.',
    interests: ['Artificial Intelligence', 'Product-Focused ML', 'Real-World Deployment', 'Innovation'],
    image: '/media/C RITHVIK BHASKAR.png',
  },
  {
    id: 'thaslim',
    name: 'SHAIK THASLIM',
    role: 'TREASURER',
    quote: '"Managing resources for maximum impact."',
    bio: 'Shaik Thaslim, an Artificial Intelligence student with experience in analytical thinking and problem-solving. As Treasurer, she ensures efficient management of resources while supporting technically driven initiatives.',
    interests: ['Applied AI', 'Intelligent Systems', 'Data-Driven Problem Solving'],
    image: '/media/SHAIK THASLIM.png',
  },
  */
  {
    id: 'haseeb',
    name: 'HASEEB RAHAMAN',
    role: 'TECH LEAD',
    quote: '"Empowering others to achieve their best."',
    bio: 'Haseeb is an experienced member passionate about building and innovating applications. He specializes in embedded systems, AI, and software architecture.',
    interests: ['Embedded Systems', 'IoT', 'Software Architecture'],
    image: '/media/HASEEB RAHAMAN.png',
  },
];

const bgTilePath = `${basePath}/media/tile.background.PNG`;

const teamDirectory = [
  {
    id: 'core',
    name: 'Core',
    members: [
      { name: 'Shashwat Mishra', role: 'President', tier: 'lead', year: '3rd Year', branch: 'CSE-AI' },
      { name: 'K. Geetha Akshaya SR', role: 'Vice President', tier: 'lead', year: '3rd Year', branch: 'CCE' },
      { name: 'K. Venkata Sahith', role: 'General Secretary', tier: 'lead', year: '3rd Year', branch: 'CSE-AI' },
    ],
  },
  {
    id: 'technical',
    name: 'Technical',
    members: [
      { name: 'Haseeb Rahaman', role: 'Technical Team Lead', tier: 'lead', year: '2nd Year', branch: 'CCE' },
      { name: 'Maheswaran R', role: 'Executive', tier: 'executive', year: '2nd Year', branch: 'CSE' },
      { name: 'Bandla Mandeep Ayyappa', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'CCE' },
      { name: 'Charitha', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'CSE-AI' },
      { name: 'Madhav Nair', role: 'Associate', tier: 'associate', year: '1st Year', branch: 'CCE' },
    ],
  },
  {
    id: 'it',
    name: 'IT',
    members: [
      { name: 'Saptarshi Pal', role: 'IT & Data Team Lead', tier: 'lead', year: '2nd Year', branch: 'AIDS' },
      { name: 'Utpal Lochan Das', role: 'Executive', tier: 'executive', year: '2nd Year', branch: 'CSE-AI' },
      { name: 'Harshit', role: 'Associate', tier: 'associate', year: '1st Year', branch: 'CSE-AI' },
    ],
  },
  {
    id: 'data',
    name: 'Data',
    members: [
      { name: 'Bonda Sree Harsha', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'AIDS' },
      { name: 'Talla Ramcharan Reddy', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'CSE' },
      { name: 'Bodavula Meghana', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'AIDS' },
      { name: 'Damarla Manvitha Sri', role: 'Associate', tier: 'associate', year: '1st Year', branch: 'CSE-AI' },
    ],
  },
  {
    id: 'operations',
    name: 'Operations Team',
    members: [
      { name: 'Harsha Vardhan Challa', role: 'Ops Team Lead', tier: 'lead', year: '2nd Year', branch: 'CSE-AI' },
      { name: 'Vishal Sri Chandra Varma', role: 'Executive', tier: 'executive', year: '2nd Year', branch: 'CSE' },
      { name: 'Beemireddy Venkata Bharghava Reddy', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'AIDS' },
      { name: 'A. Subba Kishan', role: 'Associate', tier: 'associate', year: '2nd Year', branch: 'CCE' },
    ],
  },
  {
    id: 'media',
    name: 'Media',
    members: [
      { name: 'Y Bhaargavaram', role: 'Media Team Lead', tier: 'lead', year: '3rd Year', branch: 'CSE-AI' },
      { name: 'Tharun', role: 'Executive', tier: 'executive', year: '3rd Year', branch: 'CSE-AI' },
      { name: 'Gangisetty Venkata Sai Chaturved', role: 'Associate', tier: 'associate', year: '1st Year', branch: 'QC' },
    ],
  },
  {
    id: 'pr-outreach',
    name: 'PR and Outreach',
    members: [
      { name: 'Vijaya Shruthi', role: 'PRO Team Lead', tier: 'lead', year: '1st Year', branch: 'CSE-AI' },
      { name: 'Tejasree Nallamothu', role: 'Associate', tier: 'associate', year: '1st Year', branch: 'CSE-AI' },
    ],
  },
];

const totalDirectoryMembers = teamDirectory.reduce((sum, team) => sum + team.members.length, 0);

export default function StudentMembers() {
  const [selectedMember, setSelectedMember] = useState(null);
  const [openTeams, setOpenTeams] = useState([]);
  const [mounted, setMounted] = useState(false);

  const toggleTeam = (teamId) => {
    setOpenTeams((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const allExpanded = openTeams.length === teamDirectory.length;
  const toggleAllTeams = () => {
    setOpenTeams(allExpanded ? [] : teamDirectory.map((t) => t.id));
  };

  useEffect(() => {
    setMounted(true);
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
          {teamData.map((member) => (
            <div
              key={member.id}
              className={styles.devLifeCard}
              onClick={() => setSelectedMember(member)}
            >
              <div className={styles.cardInner}>
                {/* 1. Revealed Text + View Button */}
                <div className={styles.cardText}>
                  <h2 className={styles.cyberGlowText}>{member.name}</h2>
                  <h2 className={styles.roleAccentText}>{member.role}</h2>
                  <p>{member.quote}</p>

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
                  src={`${basePath}${member.image}`}
                  alt={`${member.name} Cutout`}
                  className={`${styles.cardCutout} ${member.id === 'shashwat' ? styles.presidentCutout : ''}`}
                />
              </div>

              {/* Always-visible Name & Role below card (crucial for mobile/touch screens without hover) */}
              <div className={styles.memberMeta}>
                <p className={styles.memberNameLabel}>{member.name}</p>
                <h3 className={styles.domainTitle}>{member.role}</h3>
              </div>
            </div>
          ))}
        </div>

        {/* Minimal Team-wise Dropdown Directory */}
        <div className={styles.directoryWrapper}>
          <div className={styles.directoryHeader}>
            <div className={styles.directoryTitleGroup}>
              <h3 className={styles.directoryTitle}>TEAM ROSTER</h3>
              <span className={styles.directorySummary}>
                {String(teamDirectory.length).padStart(2, '0')} teams &middot; {totalDirectoryMembers} members
              </span>
            </div>
            <button
              type="button"
              onClick={toggleAllTeams}
              className={styles.expandAllBtn}
            >
              {allExpanded ? 'collapse all' : 'open all'}
            </button>
          </div>

          <div className={styles.accordionList}>
            {teamDirectory.map((team, teamIdx) => {
              const isOpen = openTeams.includes(team.id);
              const panelId = `team-panel-${team.id}`;

              return (
                <div
                  key={team.id}
                  className={`${styles.accordionItem} ${isOpen ? styles.accordionItemOpen : ''}`}
                >
                  <button
                    type="button"
                    className={styles.accordionTrigger}
                    onClick={() => toggleTeam(team.id)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                  >
                    <div className={styles.accordionTriggerLeft}>
                      <span className={styles.teamIndex}>
                        {String(teamIdx + 1).padStart(2, '0')}
                      </span>
                      <span className={styles.teamGroupTitle}>{team.name}</span>
                      <span className={styles.teamCountPill}>
                        {String(team.members.length).padStart(2, '0')}
                      </span>
                    </div>

                    <span
                      className={`${styles.plusIcon} ${isOpen ? styles.plusIconOpen : ''}`}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className={styles.accordionPanel}
                      >
                        <div className={styles.rosterList}>
                          {team.members.map((member, mIdx) => (
                            <motion.div
                              key={`${team.id}-${member.name}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.22,
                                delay: mIdx * 0.035,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className={styles.rosterRow}
                            >
                              <div className={styles.rosterRowMain}>
                                <span
                                  className={`${styles.rosterDot} ${
                                    member.tier === 'lead'
                                      ? styles.rosterDotLead
                                      : member.tier === 'executive'
                                        ? styles.rosterDotExecutive
                                        : ''
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className={styles.rosterName}>{member.name}</span>
                              </div>

                              <span
                                className={`${styles.rosterRolePill} ${
                                  member.tier === 'lead'
                                    ? styles.rosterRoleLead
                                    : member.tier === 'executive'
                                      ? styles.rosterRoleExecutive
                                      : ''
                                }`}
                              >
                                {member.role}
                              </span>

                              <span className={styles.rosterMeta}>
                                {member.year} &middot; {member.branch}
                              </span>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Profile Modal */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {selectedMember && (
              <motion.div
                className={styles.modalOverlay}
                role="dialog"
                aria-modal="true"
                aria-label={selectedMember.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setSelectedMember(null)}
              >
                <motion.div
                  className={styles.modalContent}
                  initial={{ scale: 0.96, y: 16, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.96, y: 16, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className={styles.closeBtn}
                    onClick={() => setSelectedMember(null)}
                    aria-label="Close modal"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>

                  {/* Left Side: Photo */}
                  <div className={styles.modalLeft}>
                    <img
                      src={`${basePath}${selectedMember.image}`}
                      alt={selectedMember.name}
                    />
                  </div>

                  {/* Right Side: Info */}
                  <div className={styles.modalRight}>
                    <h2 className={styles.modalName}>{selectedMember.name}</h2>
                    <h3 className={styles.modalRole}>{selectedMember.role}</h3>

                    <div className={styles.modalQuote}>{selectedMember.quote}</div>

                    <h4 className={styles.modalSectionTitle}>BIO</h4>
                    <p className={styles.modalDesc}>{selectedMember.bio}</p>

                    <h4 className={styles.modalSectionTitle}>RESEARCH INTERESTS</h4>
                    <div className={styles.modalTags}>
                      {selectedMember.interests.map((interest, idx) => (
                        <span key={idx} className={styles.tag}>
                          {interest}
                        </span>
                      ))}
                    </div>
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
