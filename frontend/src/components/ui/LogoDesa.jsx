import logoImg from '../../assets/logo-lampung-selatan.png';

export default function LogoDesa({ className = "w-10 h-11" }) {
  return (
    <img
      src={logoImg}
      alt="Lambang Kabupaten Lampung Selatan - Desa Way Galih"
      className={`object-contain drop-shadow-xs select-none ${className}`}
      loading="eager"
    />
  );
}
