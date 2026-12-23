import * as THREE from 'three'

export const MAX_PLAYERS = 26

// The pitch in metres: grass, markings, and either Voronoi control or the heatmap on top.
export function createPitchMaterial(heatmap) {
    return new THREE.ShaderMaterial({
        uniforms: {
            // x, y in metres, z: 0 for team A, 1 for team B
            uPlayers: { value: Array.from({ length: MAX_PLAYERS }, () => new THREE.Vector3()) },
            uCount: { value: 0 },
            uControl: { value: 0 },
            uHeat: { value: 0 },
            uHeatmap: { value: heatmap },
            uTeamA: { value: new THREE.Color('#5fb4ff') },
            uTeamB: { value: new THREE.Color('#ff8a3d') },
        },
        vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform vec3 uPlayers[${MAX_PLAYERS}];
            uniform int uCount;
            uniform float uControl;
            uniform float uHeat;
            uniform sampler2D uHeatmap;
            uniform vec3 uTeamA;
            uniform vec3 uTeamB;
            varying vec2 vUv;

            const vec2 SIZE = vec2(105.0, 68.0);

            float ink(float d) {
                float soft = fwidth(d) + 0.02;
                return 1.0 - smoothstep(0.16, 0.16 + soft, abs(d));
            }
            // Outline of a box centred on c with half size h.
            float box(vec2 p, vec2 c, vec2 h) {
                vec2 q = abs(p - c) - h;
                return ink(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
            }

            void main() {
                // Two metres of grass around the lines
                vec2 p = vec2(vUv.x, 1.0 - vUv.y) * (SIZE + 4.0) - 2.0;
                vec2 half_ = SIZE * 0.5;
                float stripe = step(0.5, fract(p.x / 10.5));
                vec3 color = mix(vec3(0.018, 0.075, 0.048), vec3(0.026, 0.1, 0.064), stripe);

                float nearA = 1e3;
                float nearB = 1e3;
                for (int i = 0; i < ${MAX_PLAYERS}; i++) {
                    if (i >= uCount) break;
                    float d = distance(p, uPlayers[i].xy);
                    if (uPlayers[i].z < 0.5) nearA = min(nearA, d); else nearB = min(nearB, d);
                }
                float seen = smoothstep(17.0, 12.0, min(nearA, nearB));
                float side = smoothstep(-0.25, 0.25, nearA - nearB);
                color = mix(color, mix(uTeamA, uTeamB, side) * 0.34, uControl * seen);

                float heat = texture2D(uHeatmap, p / SIZE).r;
                vec3 warm = mix(vec3(0.35, 0.02, 0.08), vec3(1.0, 0.2, 0.03), smoothstep(0.1, 0.5, heat));
                warm = mix(warm, vec3(1.0, 0.72, 0.2), smoothstep(0.5, 1.0, heat));
                color = mix(color, warm, uHeat * smoothstep(0.04, 0.3, heat) * 0.92);

                vec2 m = vec2(min(p.x, SIZE.x - p.x), p.y); // both ends share their markings
                float line = box(p, half_, half_);
                line = max(line, ink(p.x - half_.x) * step(0.0, p.y) * step(p.y, SIZE.y));
                line = max(line, ink(distance(p, half_) - 9.15));
                line = max(line, box(m, vec2(8.25, half_.y), vec2(8.25, 20.16)));
                line = max(line, box(m, vec2(2.75, half_.y), vec2(2.75, 9.16)));
                line = max(line, ink(distance(m, vec2(11.0, half_.y)) - 9.15) * step(16.5, m.x));
                line = max(line, 1.0 - smoothstep(0.3, 0.45, distance(m, vec2(11.0, half_.y))));
                color = mix(color, vec3(0.72, 0.82, 0.78), line * 0.75);

                gl_FragColor = vec4(color, 1.0);
                #include <colorspace_fragment>
            }
        `,
        toneMapped: false,
    })
}
