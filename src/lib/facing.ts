/** Which side of the body faces the viewer at this turn angle (radians, 0 = front). */
export const facing = (yaw: number): 'front' | 'back' => (Math.cos(yaw) >= 0 ? 'front' : 'back');
