import { FaWhatsapp, FaFacebookF, FaYoutube, FaMotorcycle } from 'react-icons/fa';
import { MdTwoWheeler } from 'react-icons/md';
import {
  LuPhone, LuMail, LuMapPin, LuClock, LuNavigation, LuHouse, LuArrowLeftRight, LuLandmark, LuShieldCheck, LuFileText,
  LuBadgeCheck, LuSearch, LuGift, LuGauge, LuUser, LuFuel, LuZap, LuCamera, LuSlidersHorizontal, LuInfo, LuPlay, LuWrench,
  LuBuilding2, LuReceipt, LuIdCard, LuRefreshCw, LuCheck, LuHourglass, LuSiren, LuHandCoins, LuMenu, LuArrowRight,
} from 'react-icons/lu';

// One place for every icon on the site (brand icons for WhatsApp / Facebook / YouTube).
export const Icon = {
  whatsapp: FaWhatsapp, facebook: FaFacebookF, youtube: FaYoutube, motorcycle: FaMotorcycle, scooter: MdTwoWheeler,
  phone: LuPhone, mail: LuMail, pin: LuMapPin, clock: LuClock, directions: LuNavigation, home: LuHouse, exchange: LuArrowLeftRight,
  finance: LuLandmark, shield: LuShieldCheck, doc: LuFileText, quality: LuBadgeCheck, search: LuSearch, gift: LuGift, km: LuGauge,
  user: LuUser, fuel: LuFuel, ev: LuZap, camera: LuCamera, filters: LuSlidersHorizontal, info: LuInfo, play: LuPlay, wrench: LuWrench,
  rto: LuBuilding2, tax: LuReceipt, licence: LuIdCard, refresh: LuRefreshCw, check: LuCheck, pending: LuHourglass, challan: LuSiren,
  sell: LuHandCoins, menu: LuMenu, arrow: LuArrowRight,
};

export function Ic({ n, size = 18, className = '', ...rest }) {
  const C = Icon[n];
  return C ? <C size={size} className={'ico ' + className} aria-hidden="true" {...rest} /> : null;
}
