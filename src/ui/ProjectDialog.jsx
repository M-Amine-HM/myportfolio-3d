import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

import ProjectLinks from './ProjectLinks.jsx'

export default function ProjectDialog({ project, onClose }) {
    const dialog = useRef()

    useEffect(() => {
        const el = dialog.current
        el.showModal()
        document.documentElement.classList.add('locked')
        return () => {
            document.documentElement.classList.remove('locked')
            el.close()
        }
    }, [])

    return (
        <dialog
            ref={dialog}
            aria-labelledby="dialog-title"
            onCancel={(e) => {
                e.preventDefault()
                onClose()
            }}
            // Only the backdrop is the dialog element itself; its content is the inner div.
            onClick={(e) => e.target === dialog.current && onClose()}
        >
            <div className="dialog">
                <div className="dialog-top">
                    <h2 id="dialog-title">{project.name}</h2>
                    <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>
                <img src={project.image} alt={`${project.name} cover`} />
                <p>{project.description}</p>
                {project.highlights && (
                    <>
                        <h3>Highlights</h3>
                        <ul>
                            {project.highlights.map((h) => (
                                <li key={h}>{h}</li>
                            ))}
                        </ul>
                    </>
                )}
                <h3>Built with</h3>
                <p>{project.stack.join(', ')}</p>
                <div className="actions">
                    <ProjectLinks project={project} />
                </div>
                {project.images.length > 1 && (
                    <>
                        <h3>Screenshots</h3>
                        <div className="shots">
                            {project.images.slice(1).map((src, i) => (
                                <a key={src} href={src} target="_blank" rel="noreferrer">
                                    <img src={src} alt={`${project.name} screenshot ${i + 1}`} loading="lazy" />
                                </a>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </dialog>
    )
}
