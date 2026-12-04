import React from 'react';

interface Props {
  speciesId: string;
  discovered: boolean;
  className?: string;
}

export const SpeciesIllustration: React.FC<Props> = ({
  speciesId,
  discovered,
  className = 'w-14 h-14',
}) => {
  const opacity = discovered ? 1 : 0.3;
  const filter = discovered ? undefined : 'grayscale(100%) brightness(0.75)';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ opacity, filter }}
      aria-hidden="true"
    >
      {speciesId === 'zorro_rojo' && (
        <g>
          <path d="M14 20L24 28L16 36Z" fill="#EA580C" />
          <path d="M50 20L40 28L48 36Z" fill="#EA580C" />
          <path d="M16 26C16 20 48 20 48 26L44 44C40 50 24 50 20 44L16 26Z" fill="#F97316" />
          <path d="M22 36L32 48L42 36C37 40 27 40 22 36Z" fill="#FEF3C7" />
          <circle cx="25" cy="31" r="2.2" fill="#1E293B" />
          <circle cx="39" cy="31" r="2.2" fill="#1E293B" />
          <circle cx="32" cy="46" r="3" fill="#1E293B" />
        </g>
      )}
      {speciesId === 'orquidea_niebla' && (
        <g>
          <path d="M32 54V28" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="18" rx="8" ry="12" fill="#3B82F6" />
          <ellipse cx="20" cy="27" rx="10" ry="7" transform="rotate(-25 20 27)" fill="#60A5FA" />
          <ellipse cx="44" cy="27" rx="10" ry="7" transform="rotate(25 44 27)" fill="#60A5FA" />
          <ellipse cx="24" cy="38" rx="7" ry="9" transform="rotate(20 24 38)" fill="#2563EB" />
          <ellipse cx="40" cy="38" rx="7" ry="9" transform="rotate(-20 40 38)" fill="#2563EB" />
          <circle cx="32" cy="29" r="5" fill="#FACC15" />
        </g>
      )}
      {speciesId === 'helecho_arbol' && (
        <g>
          <path d="M32 56V26" stroke="#854D0E" strokeWidth="5" strokeLinecap="round" />
          <path d="M32 28C22 20 12 22 10 30" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" />
          <path d="M32 28C42 20 52 22 54 30" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" />
          <path d="M32 26C24 14 16 14 14 18" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 26C40 14 48 14 50 18" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 26V11" stroke="#86EFAC" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {speciesId === 'rana_esmeralda' && (
        <g>
          <ellipse cx="32" cy="48" rx="22" ry="6" fill="#15803D" />
          <ellipse cx="32" cy="36" rx="13" ry="10" fill="#10B981" />
          <circle cx="24" cy="26" r="4.5" fill="#FACC15" />
          <circle cx="40" cy="26" r="4.5" fill="#FACC15" />
          <circle cx="24" cy="26" r="2" fill="#0F172A" />
          <circle cx="40" cy="26" r="2" fill="#0F172A" />
          <path d="M20 41C14 42 15 47 21 47" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M44 41C50 42 49 47 43 47" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {speciesId === 'loto_dorado' && (
        <g>
          <ellipse cx="32" cy="47" rx="23" ry="7" fill="#166534" />
          <path d="M32 16C26 24 26 36 32 42C38 36 38 24 32 16Z" fill="#FEF08A" />
          <path d="M22 22C18 30 22 39 30 42C28 33 27 27 22 22Z" fill="#FDE047" />
          <path d="M42 22C46 30 42 39 34 42C36 33 37 27 42 22Z" fill="#FDE047" />
          <circle cx="32" cy="36" r="4" fill="#F59E0B" />
        </g>
      )}
      {speciesId === 'garza_real' && (
        <g>
          <path d="M28 54V38M34 54V38" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="30" cy="34" rx="11" ry="7" fill="#F8FAFC" />
          <path d="M36 32C42 26 34 18 39 14" stroke="#F8FAFC" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="40" cy="14" r="4" fill="#F8FAFC" />
          <path d="M43 13L54 15L43 16Z" fill="#F59E0B" />
        </g>
      )}
      {speciesId === 'mariposa_monarca' && (
        <g>
          <path d="M30 30C20 14 8 16 10 30C12 38 22 38 30 34Z" fill="#F97316" stroke="#18181B" strokeWidth="2.5" />
          <path d="M34 30C44 14 56 16 54 30C52 38 42 38 34 34Z" fill="#F97316" stroke="#18181B" strokeWidth="2.5" />
          <path d="M30 35C22 37 14 44 18 50C24 54 30 46 30 38Z" fill="#FB923C" stroke="#18181B" strokeWidth="2.5" />
          <path d="M34 35C42 37 50 44 46 50C40 54 34 46 34 38Z" fill="#FB923C" stroke="#18181B" strokeWidth="2.5" />
          <rect x="30" y="21" width="4" height="24" rx="2" fill="#18181B" />
        </g>
      )}
      {speciesId === 'girasol_alpino' && (
        <g>
          <path d="M32 56V32" stroke="#4D7C0F" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="32" cy="24" r="14" fill="#FACC15" />
          <circle cx="32" cy="24" r="7.5" fill="#451A03" />
          <circle cx="30" cy="22" r="1.2" fill="#FDE047" />
          <circle cx="34" cy="25" r="1.2" fill="#FDE047" />
        </g>
      )}
      {speciesId === 'venado_cola_blanca' && (
        <g>
          <path d="M24 22L20 12M22 17L16 15M40 22L44 12M42 17L48 15" stroke="#E7D8C3" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32" cy="35" rx="10" ry="12" fill="#B46936" />
          <path d="M24 30L32 45L40 30Z" fill="#D97706" />
          <circle cx="28" cy="33" r="1.8" fill="#1E293B" />
          <circle cx="36" cy="33" r="1.8" fill="#1E293B" />
          <circle cx="32" cy="43" r="2.5" fill="#1E293B" />
        </g>
      )}
      {speciesId === 'buho_nival' && (
        <g>
          <ellipse cx="32" cy="36" rx="14" ry="18" fill="#E2E8F0" />
          <ellipse cx="32" cy="39" rx="9" ry="12" fill="#CBD5E1" />
          <circle cx="26" cy="25" r="4" fill="#FBBF24" />
          <circle cx="38" cy="25" r="4" fill="#FBBF24" />
          <circle cx="26" cy="25" r="1.8" fill="#0F172A" />
          <circle cx="38" cy="25" r="1.8" fill="#0F172A" />
          <path d="M30 29H34L32 33Z" fill="#64748B" />
        </g>
      )}
      {speciesId === 'hongo_luminoso' && (
        <g>
          <rect x="14" y="47" width="36" height="7" rx="3.5" fill="#5C4033" />
          <rect x="29" y="30" width="6" height="18" rx="2" fill="#99F6E4" />
          <path d="M18 32C18 22 46 22 46 32H18Z" fill="#2DD4BF" />
          <rect x="42" y="38" width="4" height="10" rx="1.5" fill="#99F6E4" />
          <path d="M36 39C36 33 52 33 52 39H36Z" fill="#14B8A6" />
        </g>
      )}
      {speciesId === 'cristal_savia' && (
        <g>
          <ellipse cx="32" cy="50" rx="18" ry="6" fill="#5C4033" />
          <polygon points="32,12 42,36 32,48 22,36" fill="#F59E0B" />
          <polygon points="20,24 27,40 20,48 14,38" fill="#D97706" />
          <polygon points="44,24 50,38 44,48 37,40" fill="#FBBF24" />
        </g>
      )}
      {speciesId === 'iguana_basalto' && (
        <g>
          <path d="M14 44C22 46 30 42 36 36" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="34" cy="34" rx="12" ry="7" transform="rotate(-15 34 34)" fill="#64748B" />
          <path d="M26 26L28 22L31 25L34 21L37 24L40 20" stroke="#06B6D4" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="46" cy="28" r="5" fill="#475569" />
          <circle cx="48" cy="27" r="1.4" fill="#FACC15" />
        </g>
      )}
      {speciesId === 'cactus_candelabro' && (
        <g>
          <rect x="28" y="16" width="8" height="38" rx="4" fill="#4D7C0F" />
          <path d="M28 36H20V24" stroke="#65A30D" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36 32H44V22" stroke="#65A30D" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="14" r="4" fill="#FACC15" />
          <circle cx="20" cy="22" r="3" fill="#FACC15" />
          <circle cx="44" cy="20" r="3" fill="#FACC15" />
        </g>
      )}
      {speciesId === 'geoda_volcanica' && (
        <g>
          <path d="M14 48L20 26L34 18L50 28L52 48Z" fill="#4B5563" />
          <polygon points="32,20 38,34 32,44 26,34" fill="#C084FC" />
          <polygon points="24,28 29,39 24,45 19,39" fill="#A855F7" />
          <polygon points="40,28 45,39 40,45 35,39" fill="#D8B4FE" />
        </g>
      )}
      {speciesId === 'cangrejo_violinista' && (
        <g>
          <ellipse cx="30" cy="36" rx="12" ry="8" fill="#F43F5E" />
          <ellipse cx="46" cy="30" rx="9" ry="6" transform="rotate(-20 46 30)" fill="#FB923C" />
          <path d="M18 36L12 42M20 40L14 47M42 39L48 46" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26" cy="27" r="2" fill="#0F172A" />
          <circle cx="34" cy="27" r="2" fill="#0F172A" />
        </g>
      )}
      {speciesId === 'estrella_mar' && (
        <g>
          <polygon
            points="32,12 37,26 52,26 40,35 45,50 32,41 19,50 24,35 12,26 27,26"
            fill="#2563EB"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="3" fill="#93C5FD" />
        </g>
      )}
      {speciesId === 'pelicano_costero' && (
        <g>
          <rect x="27" y="44" width="10" height="12" rx="2" fill="#5C4033" />
          <ellipse cx="29" cy="34" rx="10" ry="12" fill="#94A3B8" />
          <circle cx="31" cy="20" r="6" fill="#F8FAFC" />
          <path d="M35 18L54 22C50 29 40 29 35 23Z" fill="#F59E0B" />
        </g>
      )}
      {speciesId === 'espada_plateada' && (
        <g>
          <path d="M32 46L14 34M32 46L18 26M32 46L46 26M32 46L50 34M32 46L16 44M32 46L48 44" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 48V18" stroke="#7F1D1D" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="20" rx="5" ry="10" fill="#E11D48" />
          <ellipse cx="32" cy="50" rx="16" ry="4" fill="#475569" />
        </g>
      )}
      {speciesId === 'salamandra_ceniza' && (
        <g>
          <path d="M14 42C20 44 26 40 30 35" stroke="#18181B" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="34" cy="33" rx="13" ry="7" transform="rotate(-15 34 33)" fill="#18181B" />
          <circle cx="46" cy="28" r="5" fill="#18181B" />
          <circle cx="29" cy="34" r="2.2" fill="#FB923C" />
          <circle cx="36" cy="31" r="2.4" fill="#F97316" />
          <circle cx="47" cy="27" r="1.4" fill="#FACC15" />
        </g>
      )}
      {speciesId === 'helecho_lava' && (
        <g>
          <path d="M14 52L22 38L36 36L50 52Z" fill="#374151" />
          <path d="M32 39C24 28 15 27 12 33" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 39C40 28 49 27 52 33" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 39C26 22 20 18 18 22" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 39C38 22 44 18 46 22" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 39V15" stroke="#86EFAC" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {speciesId === 'halcon_crater' && (
        <g>
          <path d="M24 54L28 42H36L40 54Z" fill="#475569" />
          <ellipse cx="32" cy="34" rx="10" ry="12" fill="#334155" />
          <ellipse cx="32" cy="35" rx="6" ry="8" fill="#F8FAFC" />
          <circle cx="32" cy="21" r="6" fill="#334155" />
          <path d="M37 20L45 22L37 24Z" fill="#F59E0B" />
          <circle cx="34" cy="20" r="1.4" fill="#0F172A" />
        </g>
      )}
      {speciesId === 'colibri_esmeralda' && (
        <g>
          <path d="M26 24C14 14 8 20 18 30Z" fill="#0D9488" opacity="0.85" />
          <path d="M36 24C48 14 54 20 44 30Z" fill="#0D9488" opacity="0.85" />
          <ellipse cx="32" cy="36" rx="9" ry="12" fill="#14B8A6" />
          <ellipse cx="32" cy="33" rx="6" ry="7" fill="#5EEAD4" />
          <circle cx="32" cy="22" r="6" fill="#0F766E" />
          <path d="M36 21L56 17L37 24Z" fill="#1E293B" />
          <circle cx="34" cy="21" r="1.4" fill="#FEF08A" />
        </g>
      )}
      {speciesId === 'seta_espectral' && (
        <g>
          <ellipse cx="32" cy="52" rx="18" ry="5" fill="#1E293B" />
          <rect x="29" y="30" width="6" height="22" rx="2.5" fill="#BAE6FD" />
          <path d="M16 32C18 16 46 16 48 32H16Z" fill="#38BDF8" opacity="0.88" />
          <path d="M22 31C24 22 40 22 42 31" stroke="#E0F2FE" strokeWidth="1.5" />
          <circle cx="24" cy="22" r="1.5" fill="#7DD3FC" />
          <circle cx="39" cy="20" r="1.5" fill="#7DD3FC" />
        </g>
      )}
      {speciesId === 'ajolote_manantial' && (
        <g>
          <path d="M14 44C20 44 26 40 30 35" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="34" cy="34" rx="12" ry="7" transform="rotate(-12 34 34)" fill="#FBBF24" />
          <circle cx="46" cy="29" r="6" fill="#FDE047" />
          <path d="M40 25L35 20M40 28L34 28M52 25L57 20M52 28L58 28" stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="44" cy="28" r="1.4" fill="#0F172A" />
          <circle cx="49" cy="28" r="1.4" fill="#0F172A" />
        </g>
      )}
    </svg>
  );
};
