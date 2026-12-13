import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export function findOpenModelicaCmd(env = process.env, exists = existsSync) {
  const candidates = [
    env.OPENMODELICA_OMC,
    'C:\\Program Files\\OpenModelica1.26.3-64bit\\bin\\omc.exe',
    'C:\\Program Files\\OpenModelica\\bin\\omc.exe',
    'C:\\OpenModelica1.26.3-64bit\\bin\\omc.exe',
    '/usr/bin/omc',
    '/usr/local/bin/omc',
  ].filter(Boolean);
  return candidates.find(p => exists(p)) || null;
}

export function findGmshCmd(env = process.env, exists = existsSync) {
  const candidates = [
    env.GMSH_CMD,
    'C:\\Program Files\\FreeCAD 26.3\\bin\\gmsh.exe',
    'C:\\Program Files\\FreeCAD 1.0\\bin\\gmsh.exe',
    '/usr/bin/gmsh',
    '/usr/local/bin/gmsh',
  ].filter(Boolean);
  return candidates.find(p => exists(p)) || null;
}

async function probeWslDistros(run = execFileAsync, platform = process.platform) {
  if (platform !== 'win32') return { wslAvailable: false, distros: [] };
  try {
    const { stdout } = await run('wsl.exe', ['-l', '-q'], { timeout: 5000, windowsHide: true });
    const distros = stdout
      .replace(/\u0000/g, '')
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
    return { wslAvailable: true, distros };
  } catch {
    return { wslAvailable: false, distros: [] };
  }
}

async function probeWslBinary(distro, binary, run = execFileAsync) {
  try {
    const { stdout } = await run('wsl.exe', ['-d', distro, '--', 'which', binary], { timeout: 5000, windowsHide: true });
    const p = stdout.trim();
    return p || null;
  } catch {
    return null;
  }
}

export async function inspectExternalSolvers({
  env = process.env,
  exists = existsSync,
  run = execFileAsync,
  findFreecad = null,
  findCalculix = null,
  platform = process.platform,
} = {}) {
  const freecad = findFreecad ? findFreecad() : null;
  const calculix = findCalculix ? findCalculix() : null;
  const gmsh = findGmshCmd(env, exists);
  const openmodelica = findOpenModelicaCmd(env, exists);

  const wsl = await probeWslDistros(run, platform);
  const primaryDistro = wsl.distros.find(d => /ubuntu/i.test(d)) || wsl.distros[0] || null;

  const wslSolvers = {
    openfoam: { binary: 'simpleFoam', path: null, available: false, runtime: 'WSL2' },
    ros2: { binary: 'ros2', path: null, available: false, runtime: 'WSL2' },
    gazebo: { binary: 'gz', path: null, available: false, runtime: 'WSL2' },
    openplc: { binary: 'openplc', path: null, available: false, runtime: 'WSL2' },
  };

  if (primaryDistro) {
    for (const [key, spec] of Object.entries(wslSolvers)) {
      const found = await probeWslBinary(primaryDistro, spec.binary, run);
      wslSolvers[key] = { ...spec, distro: primaryDistro, path: found, available: Boolean(found) };
    }
  }

  return {
    ok: true,
    productionAuthorized: false,
    failClosed: true,
    native: {
      freecad: { available: Boolean(freecad), path: freecad },
      calculix: { available: Boolean(calculix), path: calculix },
      gmsh: { available: Boolean(gmsh), path: gmsh },
      openmodelica: { available: Boolean(openmodelica), path: openmodelica },
    },
    wsl: {
      available: wsl.wslAvailable,
      distro: primaryDistro,
      distros: wsl.distros,
      solvers: wslSolvers,
    },
  };
}
