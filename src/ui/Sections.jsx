import { ArrowDown, Download, Mail } from 'lucide-react'
import { SiGithub } from 'react-icons/si'
import { FaLinkedin } from 'react-icons/fa'

import { classicSite, profile } from '../data/profile.js'
import { archive, otherProjects, stations } from '../data/stops.js'
import { goTo } from '../lab/scroll.js'
import Panel from './Panels.jsx'
import ProjectLinks from './ProjectLinks.jsx'

export default function Sections({ choices, onChoose, onOpen }) {
    return (
        <main>
            <section id="entrance">
                <div className="text">
                    <h1>{profile.name}</h1>
                    <p className="role">{profile.role}</p>
                    <p>
                        I build AI products end to end, from training the model to the app people use. Walk through
                        the lab to see six of them.
                    </p>
                    <div className="actions">
                        <button type="button" className="button primary" onClick={() => goTo(stations[0].id)}>
                            Enter the lab <ArrowDown size={17} aria-hidden="true" />
                        </button>
                        <a className="button" href={profile.resume} download>
                            <Download size={17} aria-hidden="true" /> Download CV
                        </a>
                    </div>
                </div>
            </section>

            {stations.map(({ id, project }) => (
                <section key={id} id={id}>
                    <div className="text">
                        <h2>{project.name}</h2>
                        <p className="summary">{project.summary}</p>
                        <Panel id={project.id} choice={choices[project.id]} onChoose={onChoose} />
                        <div className="actions">
                            <button type="button" className="button primary" onClick={() => onOpen(project)}>
                                Project details
                            </button>
                            <ProjectLinks project={project} />
                        </div>
                    </div>
                </section>
            ))}

            <section id={archive.id}>
                <div className="text">
                    <h2>{archive.label}</h2>
                    <ul className="project-list">
                        {otherProjects.map((project) => (
                            <li key={project.id}>
                                <button type="button" onClick={() => onOpen(project)}>
                                    {project.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section id="contact">
                <div className="text">
                    <h2>Let&apos;s work together</h2>
                    <p>
                        {profile.availability}. Email is the fastest way to reach me:{' '}
                        <a href={`mailto:${profile.email}`}>{profile.email}</a>
                    </p>
                    <div className="actions">
                        <a className="button primary" href={`mailto:${profile.email}`}>
                            <Mail size={17} aria-hidden="true" /> Email me
                        </a>
                        <a className="button" href={profile.linkedin} target="_blank" rel="noreferrer">
                            <FaLinkedin size={16} aria-hidden="true" /> LinkedIn
                        </a>
                        <a className="button" href={profile.github} target="_blank" rel="noreferrer">
                            <SiGithub size={16} aria-hidden="true" /> GitHub
                        </a>
                    </div>
                    <p className="note">
                        My experience, education and certificates are in the{' '}
                        <a href={classicSite}>2D version</a>.
                    </p>
                </div>
            </section>
        </main>
    )
}
