import styles from "./About.module.css";
import TextAnimation from "./ui/scroll-text";

const STATS = [
    { number: "50+", label: "Members" },
    { number: "15+", label: "Projects" },
    { number: "3", label: "Years Active" },
];

const FEATURES = [
    {
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="5" cy="5" r="2.5" />
                <circle cx="19" cy="5" r="2.5" />
                <circle cx="5" cy="19" r="2.5" />
                <circle cx="19" cy="19" r="2.5" />
                <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
                <path d="M7 7l2.5 2.5M17 7l-2.5 2.5M7 17l2.5-2.5M17 17l-2.5-2.5" />
            </svg>
        ),
        title: "Aerial Robotics",
        description:
            "Autonomous UAVs, flight control systems, aerial perception, and stabilized multi-rotor platforms.",
    },
    {
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 11V6a2 2 0 0 0-4 0v4" />
                <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                <path d="M10 10.5V5a2 2 0 0 0-4 0v9" />
                <path d="M6 14v-1a2 2 0 0 0-2-2 2 2 0 0 0-2 2v3a6 6 0 0 0 6 6h4a6 6 0 0 0 6-6v-5a2 2 0 0 0-4 0" />
            </svg>
        ),
        title: "Prosthetics",
        description:
            "Mechatronic assistive devices, myoelectric sensing, and human-centered biomechanical actuation.",
    },
    {
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="7" width="16" height="8" rx="2" />
                <circle cx="7" cy="18" r="2.5" />
                <circle cx="17" cy="18" r="2.5" />
                <path d="M9.5 18h5M12 7V4M9 4h6" />
            </svg>
        ),
        title: "Ground Robotics",
        description:
            "Autonomous rovers, SLAM navigation, terrain-adaptive chassis, and embedded control architectures.",
    },
    {
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <ellipse cx="12" cy="13" rx="7" ry="4" />
                <path d="M12 9V6h3M5 13H2m20 0h-3M4 19c2 1 4-1 6 0s4 1 6 0 4-1 4 0" />
                <circle cx="15" cy="13" r="1" />
            </svg>
        ),
        title: "Underwater Robotics",
        description:
            "Remotely operated and autonomous underwater vehicles built for subsea sensing and propulsion.",
    },
    {
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 15l2-5h14l2 5" />
                <path d="M8 10V6h6l2 4" />
                <path d="M2 18c2 1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0 2 0 2 0" />
            </svg>
        ),
        title: "Surface Water Robotics",
        description:
            "Autonomous surface vessels engineered for aquatic monitoring, hydrographic mapping, and navigation.",
    },
];

export default function About() {
    return (
        <section className={`section ${styles.about}`} id="about">
            <div className="container">
                <div className={styles.aboutGrid}>
                    <div className={styles.aboutContent}>
                        <div style={{ marginBottom: '16px' }}>
                            <TextAnimation
                                as="span"
                                text="About Us"
                                classname="section-label"
                                direction="up"
                            />
                        </div>
                        <TextAnimation
                            as="h2"
                            text="Where engineering meets creativity"
                            classname="section-title"
                            direction="down"
                        />
                        <p className="section-description">
                            We're a community of passionate engineers, designers, and innovators working together to push the boundaries of what robots can do. From autonomous drones to AI-powered assistants, we turn ideas into reality.
                        </p>

                        <div className={styles.stats}>
                            {STATS.map((stat) => (
                                <div key={stat.label} className={`glass-card ${styles.statCard}`}>
                                    <div className={styles.statNumber}>{stat.number}</div>
                                    <div className={styles.statLabel}>{stat.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={styles.features}>
                        {FEATURES.map((feature) => (
                            <div key={feature.title} className={`glass-card ${styles.featureItem}`}>
                                <div className={styles.featureIcon}>{feature.icon}</div>
                                <div className={styles.featureContent}>
                                    <h3>{feature.title}</h3>
                                    <p>{feature.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
