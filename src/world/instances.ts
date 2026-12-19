import { createInstances } from '@react-three/drei';

/*
 * Separate instancing contexts for repeated details. Any component can drop a
 * <Merlon /> or <Lamp /> anywhere in the tree; each kind renders as ONE draw call.
 * (Lit windows use drei's default <Instances>/<Instance> context.)
 */
export const [MerlonInstances, Merlon] = createInstances();
export const [LampPostInstances, LampPost] = createInstances();
export const [LampInstances, Lamp] = createInstances();
