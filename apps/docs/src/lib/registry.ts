// Facts shown on the site come from the generated registry, never from numbers typed into a page.
import registry from '../../../../registry/registry.json';
import quarantined from '../../../../registry/quarantined-content.json';
import tokens from '../../../../registry/tokens.json';

export const counts = {
  tokens: tokens.tokens.length,
  components: registry.items.filter((item) => item.kind === 'component').length,
  patterns: registry.items.filter((item) => item.kind === 'pattern').length,
};

export const version = registry.version;

export const quarantinedEntry = {
  name: 'quarantined-content',
  tokens: quarantined.meta.tokens,
  props: Object.keys(quarantined.meta.props.properties).length,
  states: quarantined.meta.requiredStates,
};
