import type { LabTelemetry, SceneController } from '../types/science';

export async function createLabScene(
  experimentId: string,
  container: HTMLElement,
  onTelemetry: (t: LabTelemetry) => void,
  isCancelled?: () => boolean
): Promise<SceneController | null> {
  if (experimentId.includes('-ly-')) {
    const mod = await import('./scenes/physicsScenes');
    if (isCancelled?.()) return null;
    return mod.createPhysicsScene(experimentId, container, onTelemetry);
  }

  if (experimentId.includes('-hoa-')) {
    const mod = await import('./scenes/chemistryScenes');
    if (isCancelled?.()) return null;
    return mod.createChemistryScene(experimentId, container, onTelemetry);
  }

  const mod = await import('./scenes/biologyScenes');
  if (isCancelled?.()) return null;
  return mod.createBiologyScene(experimentId, container, onTelemetry);
}
