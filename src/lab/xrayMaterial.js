import * as THREE from 'three'

// Parts add their light like exposures on film: edges are bright, faces are clear.
// Where a finding sits, the film tint gives way to the Grad-CAM heat scale.
export const xrayUniforms = {
    uScan: { value: 0 },
    uSpots: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0, 0.001)) },
    uStrength: { value: new THREE.Vector3() },
}

const vertexShader = /* glsl */ `
    varying vec3 vPos;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
        vPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
    }
`

const fragmentShader = /* glsl */ `
    uniform float uScan;
    uniform vec4 uSpots[3];
    uniform vec3 uStrength;
    uniform vec3 uTint;
    uniform float uEdge;
    uniform float uFill;
    uniform float uGain;
    uniform float uHeat;
    varying vec3 vPos;
    varying vec3 vNormal;
    varying vec3 vView;

    vec3 heatScale(float t) {
        vec3 c = mix(vec3(0.3, 0.02, 0.2), vec3(0.95, 0.13, 0.03), smoothstep(0.1, 0.5, t));
        return mix(c, vec3(1.0, 0.5, 0.06), smoothstep(0.5, 1.0, t));
    }

    void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float body = uFill + pow(1.0 - facing, uEdge);

        float heat = 0.0;
        for (int i = 0; i < 3; i++) {
            float d = distance(vPos, uSpots[i].xyz) / uSpots[i].w;
            heat += exp(-d * d) * uStrength[i];
        }
        heat = clamp(heat, 0.0, 1.0);

        float line = exp(-pow((vPos.y - uScan) / 0.022, 2.0));
        float trail = smoothstep(0.35, 0.0, vPos.y - uScan) * step(uScan, vPos.y) * 0.35;

        vec3 color = mix(uTint, heatScale(heat), smoothstep(0.06, 0.3, heat));
        float light = body * uGain * (1.0 + line * 2.2 + trail) + heat * uHeat;
        // Film only adds light; heat also covers what is behind it, so it keeps its colour.
        gl_FragColor = vec4(color * light, clamp(heat * uHeat * 1.3, 0.0, 0.9));
        #include <colorspace_fragment>
    }
`

export function createXrayMaterial({ tint, edge, fill, gain, heat }) {
    return new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
            // Shared by reference: updating xrayUniforms moves every part at once.
            ...xrayUniforms,
            uTint: { value: new THREE.Color(tint) },
            uEdge: { value: edge },
            uFill: { value: fill },
            uGain: { value: gain },
            uHeat: { value: heat },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        toneMapped: false,
    })
}
