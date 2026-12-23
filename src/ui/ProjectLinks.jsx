import { ArrowUpRight } from 'lucide-react'
import { SiGithub } from 'react-icons/si'

import { isRealLink } from '../data/profile.js'

export default function ProjectLinks({ project }) {
    return (
        <>
            {isRealLink(project.live) && (
                <a className="button" href={project.live} target="_blank" rel="noreferrer">
                    Live demo <ArrowUpRight size={17} aria-hidden="true" />
                </a>
            )}
            {isRealLink(project.github) && (
                <a className="button" href={project.github} target="_blank" rel="noreferrer">
                    <SiGithub size={16} aria-hidden="true" /> Code
                </a>
            )}
        </>
    )
}
