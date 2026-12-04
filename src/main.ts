import './style.css';
import type {
  PcbSceneData,
  SolderMaskThemeId,
  LayerVisibility,
  DeveloperProfile,
} from './types/pcb';
import { SOLDER_MASK_THEMES } from './pcb/PcbBoardBuilder';
import { PcbViewer, CameraPreset } from './pcb/PcbViewer';
import { SAMPLE_DEVELOPERS } from './data/sampleDevelopers';

async function bootstrap(): Promise<void> {
  const viewport = document.getElementById('viewport')!;
  const loadingEl = document.getElementById('loading')!;

  const res = await fetch('./data/pcb-scene.json');
  if (!res.ok) {
    throw new Error(`Failed to load pcb-scene.json: ${res.status}`);
  }
  const sceneData: PcbSceneData = await res.json();

  const viewer = new PcbViewer(viewport, sceneData);
  (window as unknown as { pcbViewer: PcbViewer }).pcbViewer = viewer;

  // Apply first sample developer profile on initial load
  let currentProfile: DeveloperProfile = structuredClone(SAMPLE_DEVELOPERS[0]);
  await viewer.setDeveloperProfile(currentProfile);

  requestAnimationFrame(() => {
    loadingEl.classList.add('is-hidden');
  });

  // --- Camera Preset Buttons ---
  const presetGroup = document.getElementById('camera-presets')!;
  presetGroup.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-preset]');
    if (!btn) return;
    const preset = btn.dataset.preset as CameraPreset;
    viewer.setCameraPreset(preset);
    for (const b of presetGroup.querySelectorAll('.btn-pill')) {
      b.classList.toggle('is-active', b === btn);
    }
  });

  // --- Solder Mask Theme Swatches ---
  const swatchContainer = document.getElementById('theme-swatches')!;
  for (const theme of Object.values(SOLDER_MASK_THEMES)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${theme.id === 'black-enig' ? ' is-active' : ''}`;
    btn.dataset.theme = theme.id;
    btn.innerHTML = `<span class="swatch-dot" style="background:${theme.maskColor}"></span>${theme.name}`;
    btn.addEventListener('click', () => {
      viewer.setTheme(theme.id as SolderMaskThemeId);
      for (const b of swatchContainer.querySelectorAll('.swatch-btn')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
    swatchContainer.appendChild(btn);
  }

  // --- Layer Checkboxes ---
  for (const input of document.querySelectorAll<HTMLInputElement>('[data-vis]')) {
    input.addEventListener('change', () => {
      const key = input.dataset.vis as keyof LayerVisibility;
      viewer.setVisibility({ [key]: input.checked });
    });
  }

  // --- Sidebar Collapse ---
  const sidebarEl = document.getElementById('sidebar')!;
  document.getElementById('toggle-sidebar')!.addEventListener('click', () => {
    sidebarEl.classList.toggle('is-collapsed');
  });

  // --- Developer Presets & Live Form ---
  const fName = document.getElementById('f-name') as HTMLInputElement;
  const fEnName = document.getElementById('f-enName') as HTMLInputElement;
  const fHandle = document.getElementById('f-handle') as HTMLInputElement;
  const fBadgeNo = document.getElementById('f-badgeNo') as HTMLInputElement;
  const fRole = document.getElementById('f-role') as HTMLInputElement;
  const fDept = document.getElementById('f-dept') as HTMLInputElement;
  const fTags = document.getElementById('f-tags') as HTMLInputElement;
  const fContrib = document.getElementById('f-contrib') as HTMLTextAreaElement;
  const fAvatar = document.getElementById('f-avatar') as HTMLInputElement;

  const syncFormFromProfile = (p: DeveloperProfile) => {
    fName.value = p.name;
    fEnName.value = p.enName;
    fHandle.value = p.handle;
    fBadgeNo.value = p.badgeNo;
    fRole.value = p.role;
    fDept.value = p.department;
    fTags.value = p.tags.join(', ');
    fContrib.value = p.contributions.join('\n');
  };

  syncFormFromProfile(currentProfile);

  const presetsContainer = document.getElementById('dev-presets')!;
  SAMPLE_DEVELOPERS.forEach((dev, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dev-preset-btn${idx === 0 ? ' is-active' : ''}`;
    btn.innerHTML = `
      <img class="dev-preset-avatar" src="${dev.avatarUrl || ''}" alt="${dev.name}" />
      <div class="dev-preset-meta">
        <span class="dev-preset-name">${dev.name} · ${dev.badgeNo}</span>
        <span class="dev-preset-role">${dev.role}</span>
      </div>
    `;
    btn.addEventListener('click', () => {
      currentProfile = structuredClone(dev);
      syncFormFromProfile(currentProfile);
      void viewer.setDeveloperProfile(currentProfile);
      for (const b of presetsContainer.querySelectorAll('.dev-preset-btn')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
    presetsContainer.appendChild(btn);
  });

  let updateTimer = 0;
  const scheduleRender = () => {
    window.clearTimeout(updateTimer);
    updateTimer = window.setTimeout(() => {
      currentProfile.name = fName.value.trim() || '未命名';
      currentProfile.enName = fEnName.value.trim();
      currentProfile.handle = fHandle.value.trim();
      currentProfile.badgeNo = fBadgeNo.value.trim();
      currentProfile.role = fRole.value.trim();
      currentProfile.department = fDept.value.trim();
      currentProfile.tags = fTags.value
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
      currentProfile.contributions = fContrib.value
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      void viewer.setDeveloperProfile(currentProfile);
    }, 120);
  };

  for (const el of [fName, fEnName, fHandle, fBadgeNo, fRole, fDept, fTags, fContrib]) {
    el.addEventListener('input', scheduleRender);
  }

  fAvatar.addEventListener('change', () => {
    const file = fAvatar.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        currentProfile.avatarUrl = reader.result;
        void viewer.setDeveloperProfile(currentProfile);
      }
    };
    reader.readAsDataURL(file);
  });
}

bootstrap().catch((err) => {
  console.error(err);
});
