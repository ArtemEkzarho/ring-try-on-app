import { createContext, useContext } from 'react'
import type { Metal, Spot } from '../jewelry/placement'

export type Language = 'uk' | 'en'

interface SpotTexts {
  label: string
  fullName: string
  /** What is worn there, as the object of "flip" */
  piece: string
}

interface Texts {
  title: string
  startTitle: string
  startText: string
  openCamera: string
  privacyNote: string
  cameraError: string
  trackingError: string
  jewelryError: string
  tryAgain: string
  reloadPage: string
  camera: string
  jewelry: string
  handTracking: string
  stepDone: string
  stepLoading: string
  showHand: string
  showHandAndWrist: string
  closeCamera: string
  showJewelry: string
  handPoints: string
  flipCamera: string
  hidePanel: string
  showPanel: string
  whereToWear: string
  flip: string
  takePhoto: string
  photo: string
  photoError: string
  share: string
  save: string
  copyLink: string
  linkCopied: string
  copyFailed: string
  closePhoto: string
  addHint: string
  position: string
  turn: string
  onPhalanx: (phalanx: number, phalanxCount: number) => string
  upTheArm: (percent: number) => string
  metal: string
  metals: Record<Metal, string>
  spots: Record<Spot, SpotTexts>
}

const uk: Texts = {
  title: 'Примірка прикрас',
  startTitle: 'Приміряйте прикраси на собі',
  startText: 'Оберіть пальці для каблучок або зап’ястя для браслета.',
  openCamera: 'Увімкнути камеру',
  privacyNote: 'Відео не залишає вашого пристрою.',
  cameraError:
    'Камера не ввімкнулася. Дозвольте доступ до неї в налаштуваннях браузера й спробуйте ще раз.',
  trackingError:
    'Не вдалося завантажити розпізнавання руки. Перевірте з’єднання й спробуйте ще раз.',
  jewelryError: 'Не вдалося завантажити прикраси. Перевірте з’єднання й оновіть сторінку.',
  tryAgain: 'Спробувати ще раз',
  reloadPage: 'Оновити сторінку',
  camera: 'Камера',
  jewelry: 'Прикраси',
  handTracking: 'Розпізнавання руки',
  stepDone: 'готово',
  stepLoading: 'завантажується',
  showHand: 'Покажіть руку камері',
  showHandAndWrist: 'Покажіть камері руку й зап’ястя',
  closeCamera: 'Закрити камеру',
  showJewelry: 'Прикраси',
  handPoints: 'Точки руки',
  flipCamera: 'Інша камера',
  hidePanel: 'Сховати панель',
  showPanel: 'Показати панель',
  whereToWear: 'Де носити прикраси',
  flip: 'Перевернути',
  takePhoto: 'Зробити фото',
  photo: 'Фото з приміркою',
  photoError: 'Фото не вийшло. Спробуйте ще раз.',
  share: 'Поділитися',
  save: 'Зберегти фото',
  copyLink: 'Скопіювати посилання',
  linkCopied: 'Посилання скопійовано',
  copyFailed: 'Не вдалося скопіювати',
  closePhoto: 'Закрити фото',
  addHint: 'Торкніться пальця або зап’ястя, щоб додати прикрасу',
  position: 'Положення',
  turn: 'Поворот',
  onPhalanx: (phalanx, phalanxCount) => `Фаланга ${phalanx} з ${phalanxCount}, рахуючи від долоні`,
  upTheArm: (percent) => `${percent}% вгору по руці`,
  metal: 'Метал',
  metals: { silver: 'Срібло', gold: 'Золото', rose: 'Рожеве золото' },
  spots: {
    thumb: {
      label: 'Великий',
      fullName: 'Великий палець',
      piece: 'каблучку на великому пальці',
    },
    index: {
      label: 'Вказівний',
      fullName: 'Вказівний палець',
      piece: 'каблучку на вказівному пальці',
    },
    middle: {
      label: 'Середній',
      fullName: 'Середній палець',
      piece: 'каблучку на середньому пальці',
    },
    ring: {
      label: 'Підмізинний',
      fullName: 'Підмізинний палець',
      piece: 'каблучку на підмізинному пальці',
    },
    pinky: { label: 'Мізинець', fullName: 'Мізинець', piece: 'каблучку на мізинці' },
    wrist: { label: 'Зап’ястя', fullName: 'Зап’ястя', piece: 'браслет на зап’ясті' },
  },
}

const en: Texts = {
  title: 'Jewelry Try-On',
  startTitle: 'Try jewelry on your own hand',
  startText: 'Pick fingers for rings or the wrist for a bracelet.',
  openCamera: 'Open camera',
  privacyNote: 'Video never leaves your device.',
  cameraError:
    'The camera didn’t open. Allow camera access in your browser settings, then try again.',
  trackingError: 'Hand tracking didn’t load. Check your connection, then try again.',
  jewelryError: 'The jewelry didn’t load. Check your connection, then reload the page.',
  tryAgain: 'Try again',
  reloadPage: 'Reload page',
  camera: 'Camera',
  jewelry: 'Jewelry',
  handTracking: 'Hand tracking',
  stepDone: 'ready',
  stepLoading: 'loading',
  showHand: 'Show your hand to the camera',
  showHandAndWrist: 'Show your hand and wrist to the camera',
  closeCamera: 'Close camera',
  showJewelry: 'Show jewelry',
  handPoints: 'Hand points',
  flipCamera: 'Flip camera',
  hidePanel: 'Hide panel',
  showPanel: 'Show panel',
  whereToWear: 'Where to wear jewelry',
  flip: 'Flip',
  takePhoto: 'Take a photo',
  photo: 'Try-on photo',
  photoError: 'The photo didn’t come out. Try again.',
  share: 'Share',
  save: 'Save photo',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
  copyFailed: 'Copying failed',
  closePhoto: 'Close photo',
  addHint: 'Tap a finger or the wrist to add jewelry',
  position: 'Position',
  turn: 'Turn',
  onPhalanx: (phalanx, phalanxCount) =>
    `Phalanx ${phalanx} of ${phalanxCount}, counting from the palm`,
  upTheArm: (percent) => `${percent}% up the arm`,
  metal: 'Metal',
  metals: { silver: 'Silver', gold: 'Gold', rose: 'Rose gold' },
  spots: {
    thumb: { label: 'Thumb', fullName: 'Thumb', piece: 'ring on the thumb' },
    index: { label: 'Index', fullName: 'Index finger', piece: 'ring on the index finger' },
    middle: { label: 'Middle', fullName: 'Middle finger', piece: 'ring on the middle finger' },
    ring: { label: 'Ring', fullName: 'Ring finger', piece: 'ring on the ring finger' },
    pinky: { label: 'Pinky', fullName: 'Pinky', piece: 'ring on the pinky' },
    wrist: { label: 'Wrist', fullName: 'Wrist', piece: 'bracelet on the wrist' },
  },
}

export const TEXTS: Record<Language, Texts> = { uk, en }

export const TextsContext = createContext(uk)

export const useTexts = () => useContext(TextsContext)
