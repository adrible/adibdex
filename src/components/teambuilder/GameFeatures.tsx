import { localized } from '@/lib/language';
import { MOD_NAMES, type TbDex } from '@/features/teambuilder/data';
import { list } from '@/features/teambuilder/verdict';
import { regionLabel, regionalFormLabel } from './labels';

interface Feature {
  id: string;
  title: string;
  text: string;
}

/** What sets the selected game apart: its battle mechanics and its exclusive Pokémon. */
function gameFeatures(dex: TbDex): Feature[] {
  const mechanics = dex.mechanics;
  if (!mechanics) return [];
  const features: Feature[] = [];
  const pickable = dex.pickable;
  const mod = mechanics.mod;
  if (mod) {
    const name = MOD_NAMES[mod.id];
    features.push({
      id: 'mod',
      title: localized(`Pokémon no ${name}`, `Pokémon in ${name}`),
      text:
        mod.id === 'cobblemon'
          ? localized(
              `${mod.species} de ${mod.total} Pokémon estão na versão ${mod.version} do mod. A escolha mostra só eles, com os golpes que aprendem lá.`,
              `${mod.species} of ${mod.total} Pokémon are in version ${mod.version} of the mod. The picker shows only them, with the moves they learn there.`,
            )
          : localized(
              `Todos os ${mod.species} Pokémon estão no mod (versão ${mod.version}), com Megas, Movimentos Z, Dynamax e Tera.`,
              `All ${mod.species} Pokémon are in the mod (version ${mod.version}), with Megas, Z-Moves, Dynamax and Tera.`,
            ),
    });
    if (mod.id === 'cobblemon')
      features.push({
        id: 'battles',
        title: localized('Batalhas', 'Battles'),
        text: localized(
          'Regras da 9ª geração, sem Mega Evolução, Movimentos Z, Dynamax nem Terastalização. Addons de fãs, como o Mega Showdown, acrescentam essas mecânicas.',
          'Generation 9 rules, without Mega Evolution, Z-Moves, Dynamax or Terastallization. Fan addons such as Mega Showdown add those mechanics.',
        ),
      });
    features.push({
      id: 'minecraft',
      title: localized('Levar ao Minecraft', 'Take it to Minecraft'),
      text:
        mod.id === 'cobblemon'
          ? localized(
              'Em Exportar, cada membro vira um comando /pokegive para colar no chat de um mundo com cheats.',
              'In Export, each member becomes a /pokegive command to paste in the chat of a world with cheats.',
            )
          : localized(
              'Em Exportar, copie o texto do Showdown: o Editor de Pokémon do Pixelmon, usado por operadores, importa esse texto.',
              'In Export, copy the Showdown text: Pixelmon’s Pokémon Editor, used by operators, imports it.',
            ),
    });
  }
  if (mechanics.mega) {
    const count = dex.pokemon.filter((p) => p.mega).length;
    features.push({
      id: 'mega',
      title: localized('Mega Evolução', 'Mega Evolution'),
      text: localized(
        `Um Pokémon por batalha Mega Evolui segurando a Mega Stone. ${count} Megas aqui: escolha no campo Forma.`,
        `One Pokémon per battle Mega Evolves holding its Mega Stone. ${count} Megas here: pick one in the Form field.`,
      ),
    });
  }
  if (mechanics.zMoves) {
    features.push({
      id: 'z',
      title: localized('Movimentos Z', 'Z-Moves'),
      text: localized(
        'Uma vez por batalha, um golpe vira Movimento Z se o Pokémon segurar o Cristal Z do tipo dele. Escolha o cristal no campo Item.',
        'Once per battle, a move becomes a Z-Move if the Pokémon holds the Z-Crystal of its type. Pick the crystal in the Item field.',
      ),
    });
  }
  if (mechanics.maxMoves) {
    const count = Object.keys(mechanics.gmax ?? {}).length;
    features.push({
      id: 'dynamax',
      title: localized('Dynamax e Gigantamax', 'Dynamax and Gigantamax'),
      text: localized(
        `Por 3 turnos, o Pokémon cresce e os golpes viram Max Moves. ${count} Pokémon daqui têm forma Gigantamax, com um G-Max Move próprio.`,
        `For 3 turns the Pokémon grows and its moves become Max Moves. ${count} Pokémon here have a Gigantamax form with their own G-Max Move.`,
      ),
    });
  }
  if (mechanics.tera) {
    features.push({
      id: 'tera',
      title: localized('Terastalização', 'Terastallization'),
      text: localized(
        'Uma vez por batalha, o Pokémon passa a ser do seu Tipo Tera, que pode ser outro tipo. Escolha o Tipo Tera de cada membro.',
        'Once per battle, the Pokémon turns into its Tera Type, which can be a different type. Pick each member’s Tera Type.',
      ),
    });
  }
  if (mechanics.versions) {
    const counts = mechanics.versions.map(
      (version) => [version, pickable.filter((p) => p.only === version).length] as const,
    );
    features.push({
      id: 'versions',
      title: localized('Exclusivos de versão', 'Version exclusives'),
      text: localized(
        `${list(
          counts.map(([version, n]) => `${n} só em ${version}`),
          'e',
        )}. Na outra versão, só por troca.`,
        `${list(
          counts.map(([version, n]) => `${n} only in ${version}`),
          'and',
        )}. In the other version, only by trading.`,
      ),
    });
  }
  const region = mechanics.region;
  const forms = region ? pickable.filter((p) => p.regional === region).length : 0;
  if (region && forms) {
    features.push({
      id: 'regional',
      title: localized(
        `Formas de ${regionLabel(region)}`,
        regionalFormLabel(region).replace(/ form$/, ' forms'),
      ),
      text: localized(
        `${forms} Pokémon têm aqui uma forma regional, com outros tipos e golpes.`,
        `${forms} Pokémon have a regional form here, with other types and moves.`,
      ),
    });
  }
  return features;
}

export function GameFeatures({ dex, title }: { dex: TbDex; title: string }) {
  const features = gameFeatures(dex);
  if (!features.length) return null;
  const region = dex.mechanics?.region;
  return (
    <section className="tb-game" aria-labelledby="tb-game-title">
      <h3 id="tb-game-title">
        {localized('Neste jogo', 'In this game')}: {title}
        {region ? ` · ${regionLabel(region)}` : ''}
      </h3>
      <ul>
        {features.map((feature) => (
          <li key={feature.id} className={`tb-game-${feature.id}`}>
            <strong>{feature.title}</strong>
            <small>{feature.text}</small>
          </li>
        ))}
      </ul>
      {(dex.mechanics?.versions || (region && features.some((f) => f.id === 'regional'))) && (
        <p className="tb-note">
          {localized(
            'Na escolha de Pokémon, filtre os exclusivos; eles também ganham uma etiqueta.',
            'When choosing a Pokémon, filter the exclusives; they also get a tag.',
          )}
        </p>
      )}
    </section>
  );
}
