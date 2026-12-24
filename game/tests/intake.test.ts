import { describe, expect, it } from 'vitest';
import { boneOf } from '../art3d/intake';
const T: Record<string, string[]> = {
  C_Hips: ['mixamorigHips', 'Hips', 'pelvis', 'J_Bip_C_Hips', 'Hip', 'Bip001 Pelvis'], C_Head: ['mixamorigHead', 'Head', 'head', 'J_Bip_C_Head'], C_Neck: ['mixamorigNeck', 'neck', 'neck_01'],
  L_Shoulder: ['mixamorigLeftShoulder', 'clavicle_l', 'L_Clavicle', 'DEF-shoulderL', 'J_Bip_L_Shoulder', 'LeftShoulder'], L_UpperArm: ['mixamorigLeftArm', 'LeftArm', 'upperarm_l', 'L_Upperarm', 'DEF-upper_armL', 'leftUpperArm', 'J_Bip_L_UpperArm'],
  R_LowerArm: ['mixamorigRightForeArm', 'RightForeArm', 'lowerarm_r', 'R_Forearm', 'DEF-forearmR', 'rightLowerArm'], R_Hand: ['mixamorigRightHand', 'RightHand', 'hand_r', 'R_Hand', 'DEF-handR'],
  L_UpperLeg: ['mixamorigLeftUpLeg', 'LeftUpLeg', 'thigh_l', 'L_Thigh', 'DEF-thighL'], L_LowerLeg: ['mixamorigLeftLeg', 'LeftLeg', 'calf_l', 'L_Calf', 'DEF-shinL', 'J_Bip_L_LowerLeg'], R_Foot: ['mixamorigRightFoot', 'foot_r', 'R_Foot', 'RightFoot'], L_ToeBase: ['mixamorigLeftToeBase', 'ball_l', 'L_ToeBase', 'LeftToeBase'],
  L_Index2: ['mixamorigLeftHandIndex2', 'index_02_l', 'leftIndexIntermediate', 'J_Bip_L_Index2'], R_Little1: ['mixamorigRightHandPinky1', 'pinky_01_r', 'J_Bip_R_Little1'], L_Thumb3: ['mixamorigLeftHandThumb3', 'thumb_03_l'],
};
describe('intake of delivered models', () => {
  for (const n in T) it(n, () => { for (const x of T[n]) expect(boneOf(x), x).toBe(n); });
  it('ignores helpers and hanging parts', () => { for (const x of ['J_Aim_L_Shoulder', 'J_Roll_L_UpperArm', 'thigh_twist_01_l', 'L_CalfTwist01', 'J_Sec_Hair1_01', 'Skirt_L_01', 'mixamorigHeadTop_End', 'LeftEye', 'ik_hand_l']) expect(boneOf(x), x).toBeUndefined(); });
});
