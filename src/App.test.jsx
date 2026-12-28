import { render, screen, fireEvent, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import App from './App.jsx';

describe('App', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.42);
    localStorage.removeItem('aether-decks');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem('aether-decks');
  });

  it('renders root shell and default dex view', () => {
    render(<App />);
    expect(screen.getByTestId('aether-root')).toBeInTheDocument();
    expect(screen.getByTestId('aether-view-dex')).toBeInTheDocument();
    expect(screen.getByTestId('aether-main')).toBeInTheDocument();
  });

  it('switches views when nav tabs are clicked', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByTestId('aether-view-dex')).toBeInTheDocument();

    await user.click(screen.getByTestId('aether-nav-arena'));
    expect(screen.queryByTestId('aether-view-dex')).not.toBeInTheDocument();
    expect(screen.getByTestId('aether-view-arena')).toBeInTheDocument();

    await user.click(screen.getByTestId('aether-nav-oracle'));
    expect(screen.getByTestId('aether-view-oracle')).toBeInTheDocument();

    await user.click(screen.getByTestId('aether-nav-forge'));
    expect(screen.getByTestId('aether-view-forge')).toBeInTheDocument();

    await user.click(screen.getByTestId('aether-nav-dex'));
    expect(screen.getByTestId('aether-view-dex')).toBeInTheDocument();
  });

  it('opens and closes settings modal', () => {
    render(<App />);
    expect(screen.queryByTestId('aether-modal-settings')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('aether-settings-open-desktop'));
    expect(screen.getByTestId('aether-modal-settings')).toBeInTheDocument();
    expect(screen.getByTestId('aether-modal-settings-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('aether-settings-close'));
    expect(screen.queryByTestId('aether-modal-settings')).not.toBeInTheDocument();
  });

  it('opens card detail modal from dex and closes it', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('The Fool')).toBeInTheDocument();
    await user.click(screen.getByText('The Fool'));

    const modal = screen.getByTestId('aether-modal-card');
    expect(modal).toBeInTheDocument();
    expect(within(modal).getByText('The Fool')).toBeInTheDocument();

    await user.click(screen.getByTestId('aether-modal-card-close'));
    expect(screen.queryByTestId('aether-modal-card')).not.toBeInTheDocument();
  });

  it('oracle draw populates spread', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-oracle'));

    expect(screen.getByTestId('aether-view-oracle')).toBeInTheDocument();
    await user.click(screen.getByTestId('aether-oracle-draw'));

    expect(screen.getByText('T-Minus (Past)')).toBeInTheDocument();
  });

  it('renders successfully when localStorage contains corrupted JSON', () => {
    localStorage.setItem(
      'aether-decks',
      '{"broken json that will never parse][',
    );
    render(<App />);
    expect(screen.getByTestId('aether-root')).toBeInTheDocument();
    expect(screen.getByTestId('aether-view-dex')).toBeInTheDocument();
    // The corrupted value must be gone — either removed (null) or replaced with valid JSON by
    // the persistence effect. Either way, the stored string must not be the corrupted payload.
    const stored = localStorage.getItem('aether-decks');
    if (stored !== null) {
      expect(() => JSON.parse(stored)).not.toThrow();
    }
  });

  it('forge compiles a card with a unique ID that does not collide with existing deck', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));
    await user.click(screen.getByTestId('aether-forge-compile'));

    const saved = localStorage.getItem('aether-decks');
    const savedState = JSON.parse(saved);
    const savedDeck = savedState.decks.find(
      (d) => d.id === savedState.activeDeckId,
    ).cards;
    const ids = savedDeck.map(c => c.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);

    const forgedCard = savedDeck[savedDeck.length - 1];
    expect(forgedCard.id).not.toBe('018');
    expect(forgedCard.id).not.toBe('019');
  });

  it('handleImageUpload: forge field edits during async file read are not overwritten (no stale closure)', async () => {
    const user = userEvent.setup();

    let capturedOnloadend = null;
    const fakeResult = 'data:image/png;base64,FAKE';
    vi.stubGlobal('FileReader', class {
      constructor() { this.result = fakeResult; }
      set onloadend(fn) { capturedOnloadend = fn; }
      readAsDataURL() {}
    });

    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    // Edit the name BEFORE triggering the upload so it's in the closure
    const nameInput = screen.getByDisplayValue('New Entity');
    await user.clear(nameInput);
    await user.type(nameInput, 'Cosmic Terror');

    // Trigger the file input (fires onloadend asynchronously via our mock)
    const fileInput = document.querySelector('input[type="file"]');
    const fakeFile = new File(['data'], 'art.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    // Edit name AGAIN while the "async" read is in-flight
    await user.clear(nameInput);
    await user.type(nameInput, 'Void Specter');

    // Now fire onloadend — with the stale-closure bug, this would overwrite the name
    // back to 'Cosmic Terror'; with the fix it should leave 'Void Specter' intact
    expect(capturedOnloadend).toBeTruthy();
    capturedOnloadend();

    expect(nameInput.value).toBe('Void Specter');

    vi.unstubAllGlobals();
  });

  it('usePersistedDeck logs telemetry warning when storage.save reports quota failure', async () => {
    const { createMemoryDeckStorage } =
      await import('./adapters/memoryDeckStorage.js');

    const storage = createMemoryDeckStorage();
    const alwaysFailSave = {
      load: storage.load,
      save: () => ({ ok: false, error: 'QuotaExceededError: exceeded quota' }),
      clear: storage.clear,
    };
    const telemetry = { log: vi.fn() };

    render(<App storage={alwaysFailSave} telemetry={telemetry} />);

    // The persistence effect fires on mount; the save should fail and be logged
    expect(telemetry.log).toHaveBeenCalledWith(
      'warn',
      'DECKS_SAVE_QUOTA_EXCEEDED',
      expect.objectContaining({
        error: expect.stringContaining('QuotaExceededError'),
      }),
    );
  });

  it('Arena Mode Selector updates UI and disables combat when Combat Disabled is selected', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-arena'));

    expect(screen.getByTestId('aether-arena-mode-select')).toBeInTheDocument();
    expect(screen.getByTestId('aether-arena-log')).toHaveTextContent(
      'WAITING FOR DATA INPUT',
    );

    // Select 'Combat Disabled' mode
    const select = screen.getByTestId('aether-arena-mode-select');
    await user.selectOptions(select, 'combatDisabled');

    expect(screen.getByTestId('aether-arena-log')).toHaveTextContent(
      'SYSTEMS IN HARMONY. NO CLASH POSSIBLE.',
    );
    expect(screen.getByTestId('aether-arena-clash')).toBeDisabled();
    expect(screen.getByTestId('aether-arena-clash')).toHaveTextContent(
      'COMBAT DISABLED',
    );
  });

  it('allows selecting a custom deck back in the Settings modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open settings modal
    await user.click(screen.getByTestId('aether-settings-open-desktop'));
    expect(screen.getByTestId('aether-modal-settings')).toBeInTheDocument();

    // Select 'Cyberpunk Grid' deck back
    const select = screen.getByTestId('aether-settings-deckback');
    expect(select).toBeInTheDocument();
    expect(select.value).toBe('standard');

    await user.selectOptions(select, 'cyberpunkGrid');
    expect(select.value).toBe('cyberpunkGrid');
  });

  it('allows customizing frame, hat, rarity, and ability in the Forge view', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    // Check selectors exist
    const frameSelect = screen.getByTestId('aether-forge-frame');
    const hatSelect = screen.getByTestId('aether-forge-hat');
    const raritySelect = screen.getByTestId('aether-forge-rarity');
    const abilitySelect = screen.getByTestId('aether-forge-ability');

    expect(frameSelect).toBeInTheDocument();
    expect(hatSelect).toBeInTheDocument();
    expect(raritySelect).toBeInTheDocument();
    expect(abilitySelect).toBeInTheDocument();

    // Select custom properties
    await user.selectOptions(frameSelect, 'glitchMatrix');
    await user.selectOptions(hatSelect, 'cyberCrown');
    await user.selectOptions(raritySelect, 'glitched');
    await user.selectOptions(abilitySelect, 'voidShield');

    expect(frameSelect.value).toBe('glitchMatrix');
    expect(hatSelect.value).toBe('cyberCrown');
    expect(raritySelect.value).toBe('glitched');
    expect(abilitySelect.value).toBe('voidShield');
  });

  it('allows changing Oracle layouts and drawing different card counts', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-oracle'));

    const layoutSelect = screen.getByTestId('aether-oracle-layout-select');
    expect(layoutSelect).toBeInTheDocument();
    expect(layoutSelect.value).toBe('threeCard');

    // Draw standard 3 card spread
    await user.click(screen.getByTestId('aether-oracle-draw'));
    expect(screen.getByText('T-Minus (Past)')).toBeInTheDocument();

    // Change to Celtic Cross (clears spread)
    await user.selectOptions(layoutSelect, 'celticCross');
    expect(screen.queryByText('T-Minus (Past)')).not.toBeInTheDocument();

    // Draw Celtic Cross (5 cards)
    await user.click(screen.getByTestId('aether-oracle-draw'));
    expect(screen.getByText('Goal')).toBeInTheDocument();
    expect(screen.getByText('Past')).toBeInTheDocument();
    expect(screen.getByText('Future')).toBeInTheDocument();

    // Change to The Clash
    await user.selectOptions(layoutSelect, 'theClash');
    expect(screen.queryByText('Goal')).not.toBeInTheDocument();

    // Draw The Clash (3 cards)
    await user.click(screen.getByTestId('aether-oracle-draw'));
    expect(screen.getByText('Alpha (Thesis)')).toBeInTheDocument();
    expect(screen.getByText('Omega (Antithesis)')).toBeInTheDocument();
    expect(screen.getByText('Synthesis (Outcome)')).toBeInTheDocument();
  });

  it('supports multiple deck management (create, switch, duplicate, rename, delete)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Check initial deck selector exists
    const deckSelect = screen.getByTestId('aether-deck-select');
    expect(deckSelect).toBeInTheDocument();
    expect(deckSelect.value).toBe('default');

    // Create a new deck
    await user.click(screen.getByText(/NEW_DECK/i));
    const nameInput = screen.getByPlaceholderText('DECK NAME');
    await user.type(nameInput, 'MY CUSTOM DECK');
    await user.click(nameInput.parentElement.querySelector('button')); // click Check button

    // Check we switched to the new deck
    expect(deckSelect.value).not.toBe('default');
    expect(screen.getByText('MY CUSTOM DECK')).toBeInTheDocument();

    // Duplicate deck
    await user.click(screen.getByText(/CLONE_DECK/i));
    expect(screen.getByText('MY CUSTOM DECK COPY')).toBeInTheDocument();

    // Delete deck
    await user.click(screen.getByText(/DELETE_DECK/i));
    expect(screen.queryByText('MY CUSTOM DECK COPY')).not.toBeInTheDocument();
  });

  it('supports interactive card flipping and reveals', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Toggle card backs in Dex view
    const cardBacksBtn = screen.getByText('CARD_BACKS');
    await user.click(cardBacksBtn);
    // When card backs are shown, cards are face-down (isFlipped={false})

    // Go to Oracle view
    await user.click(screen.getByTestId('aether-nav-oracle'));
    await user.click(screen.getByTestId('aether-oracle-draw'));

    // Cards start face-down (unrevealed). "REVEAL ALL" button should be visible.
    const revealAllBtn = screen.getByText('REVEAL ALL');
    expect(revealAllBtn).toBeInTheDocument();

    // Click "REVEAL ALL"
    await user.click(revealAllBtn);
    expect(screen.queryByText('REVEAL ALL')).not.toBeInTheDocument();
  });

  it('supports TCG playmat layouts (MTG, Yu-Gi-Oh, Pokémon) in the Arena view', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-arena'));

    const rulesetSelect = screen.getByTestId('aether-arena-ruleset-select');
    expect(rulesetSelect).toBeInTheDocument();

    // MTG Battlefield
    await user.selectOptions(rulesetSelect, 'mtg');
    expect(screen.getByText('P1 Battlefield')).toBeInTheDocument();
    expect(screen.getByText('P1 Hand')).toBeInTheDocument();
    expect(screen.getByText('P1 Graveyard')).toBeInTheDocument();
    expect(screen.getByText('P1 Library')).toBeInTheDocument();
    expect(screen.getByText('P1 Commander')).toBeInTheDocument();

    // Yu-Gi-Oh! Duel Field
    await user.selectOptions(rulesetSelect, 'yugioh');
    expect(screen.getByText('P1 Monster Zone')).toBeInTheDocument();
    expect(screen.getByText('P1 Spell & Trap')).toBeInTheDocument();
    expect(screen.getByText('P1 Field Spell')).toBeInTheDocument();
    expect(screen.getByText('P1 Graveyard')).toBeInTheDocument();
    expect(screen.getByText('Shadow Realm')).toBeInTheDocument();

    // Pokémon TCG Arena
    await user.selectOptions(rulesetSelect, 'pokemon');
    expect(screen.getByText('P1 Active Pokémon')).toBeInTheDocument();
    expect(screen.getByText('P1 Bench')).toBeInTheDocument();
    expect(screen.getByText('P1 Prizes')).toBeInTheDocument();
    expect(screen.getByText('P1 Discard Pile')).toBeInTheDocument();
  });

  it('saveForgeCard: cosmetic fields are fully reset after compile (stale-spread regression)', async () => {
    const user = userEvent.setup();

    let capturedOnloadend = null;
    const fakeResult = 'data:image/png;base64,FAKE';
    vi.stubGlobal('FileReader', class {
      constructor() { this.result = fakeResult; }
      set onloadend(fn) { capturedOnloadend = fn; }
      readAsDataURL() {}
    });

    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    // Set every cosmetic / override to a non-default value
    await user.selectOptions(screen.getByTestId('aether-forge-frame'), 'neonGlow');
    await user.selectOptions(screen.getByTestId('aether-forge-hat'), 'cyberCrown');
    await user.selectOptions(screen.getByTestId('aether-forge-rarity'), 'ultra-rare');
    await user.selectOptions(screen.getByTestId('aether-forge-ability'), 'overdrive');
    await user.click(screen.getByText('LORE VISIBLE'));
    await user.click(screen.getByText('STATS VISIBLE'));

    const fileInput = document.querySelector('input[type="file"]');
    const fakeFile = new File(['data'], 'art.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });
    expect(capturedOnloadend).toBeTruthy();
    act(() => {
      capturedOnloadend();
    });
    expect(screen.getByText('REPLACE CUSTOM ARTWORK')).toBeInTheDocument();
    expect(screen.getByText('LORE HIDDEN')).toBeInTheDocument();
    expect(screen.getByText('STATS HIDDEN')).toBeInTheDocument();

    // Compile → navigate to dex → come back to forge
    await user.click(screen.getByTestId('aether-forge-compile'));
    await user.click(screen.getByTestId('aether-nav-forge'));

    // All cosmetic / override fields must be back at their defaults
    expect(screen.getByTestId('aether-forge-frame').value).toBe('standard');
    expect(screen.getByTestId('aether-forge-hat').value).toBe('none');
    expect(screen.getByTestId('aether-forge-rarity').value).toBe('common');
    expect(screen.getByTestId('aether-forge-ability').value).toBe('none');
    expect(screen.getByText('LORE VISIBLE')).toBeInTheDocument();
    expect(screen.getByText('STATS VISIBLE')).toBeInTheDocument();
    expect(screen.getByText('UPLOAD CUSTOM ARTWORK')).toBeInTheDocument();
    expect(screen.queryByText('REPLACE CUSTOM ARTWORK')).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('validates banlist at the boundary in the Arena view', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-arena'));

    const rulesetSelect = screen.getByTestId('aether-arena-ruleset-select');
    await user.selectOptions(rulesetSelect, 'mtg');

    // Click on 'The Magician' (ID '001') which is banned in MTG ruleset
    const magicianCard = screen.getByText('The Magician');
    expect(magicianCard).toBeInTheDocument();

    await user.click(magicianCard);

    // It should show a ban warning in the battle log
    expect(screen.getByTestId('aether-arena-log')).toHaveTextContent('BANNED IN MTG BATTLEFIELD');
  });

  it('rename deck control survives orphan activeDeckId storage without throwing', async () => {
    const fixturesModule = await import('./test/fixtures/AetherTestFixtures.js');
    const harness = new fixturesModule.AetherTestFixtures();
    const orphaned = harness.orphanActiveDeckState();

    localStorage.setItem(
      harness.storageKeys.multiDeck,
      JSON.stringify(orphaned),
    );

    const user = userEvent.setup();
    render(<App />);

    const renameButton = screen.getByTitle('Rename Deck');
    await user.click(renameButton);

    expect(screen.getByDisplayValue('AETHER DECK')).toBeInTheDocument();
    expect(screen.getByTestId('aether-root')).toBeInTheDocument();
  });
});

describe('Forge edit, delete, validation, and cosmetics', () => {
  const storedCards = () =>
    JSON.parse(localStorage.getItem('aether-decks')).decks[0].cards;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('edit in forge overwrites the selected card in place without adding a duplicate', async () => {
    const user = userEvent.setup();
    render(<App />);
    const before = storedCards().length;

    await user.click(screen.getByText('The Fool'));
    await user.click(screen.getByTestId('aether-modal-card-edit'));

    expect(screen.getByTestId('aether-view-forge')).toBeInTheDocument();
    expect(screen.getByTestId('aether-forge-edit-banner')).toHaveTextContent('EDITING_ENTITY 000');

    const nameInput = screen.getByDisplayValue('The Fool');
    await user.clear(nameInput);
    await user.type(nameInput, 'Fool Prime');
    await user.click(screen.getByTestId('aether-forge-compile'));

    const cards = storedCards();
    expect(cards).toHaveLength(before);
    expect(cards.find((c) => c.id === '000').name).toBe('Fool Prime');
    expect(screen.queryByTestId('aether-forge-edit-banner')).not.toBeInTheDocument();
  });

  it('cancel edit leaves the deck untouched and clears edit mode', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText('The Fool'));
    await user.click(screen.getByTestId('aether-modal-card-edit'));

    await user.click(screen.getByTestId('aether-forge-edit-cancel'));

    expect(screen.queryByTestId('aether-forge-edit-banner')).not.toBeInTheDocument();
    expect(storedCards().find((c) => c.id === '000').name).toBe('The Fool');
  });

  it('delete requires a second confirmation step and removes the card', async () => {
    const user = userEvent.setup();
    render(<App />);
    const before = storedCards().length;

    await user.click(screen.getByText('The Fool'));
    await user.click(screen.getByTestId('aether-modal-card-delete'));
    expect(storedCards()).toHaveLength(before);

    await user.click(screen.getByTestId('aether-modal-card-delete-confirm'));

    expect(storedCards()).toHaveLength(before - 1);
    expect(storedCards().find((c) => c.id === '000')).toBeUndefined();
    expect(screen.queryByTestId('aether-modal-card')).not.toBeInTheDocument();
  });

  it('delete is blocked and disabled when the deck has only one card', async () => {
    const user = userEvent.setup();
    const { default: defaultDeck } = await import('./default_deck.json');
    localStorage.setItem(
      'aether-decks',
      JSON.stringify({
        activeDeckId: 'solo',
        decks: [{ id: 'solo', name: 'SOLO', deckBack: 'standard', cards: [defaultDeck[0]] }],
      }),
    );
    render(<App />);

    await user.click(screen.getByText('The Fool'));
    expect(screen.getByTestId('aether-modal-card-delete')).toBeDisabled();
    expect(storedCards()).toHaveLength(1);
  });

  it('blocks compile with an inline error when the entity designation is empty', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    const nameInput = screen.getByDisplayValue('New Entity');
    await user.clear(nameInput);

    expect(screen.getByTestId('aether-forge-error')).toHaveTextContent('ENTITY DESIGNATION REQUIRED');
    expect(screen.getByTestId('aether-forge-compile')).toBeDisabled();

    await user.type(nameInput, 'Void Herald');

    expect(screen.queryByTestId('aether-forge-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('aether-forge-compile')).toBeEnabled();
  });

  it('reset cosmetics clears frame, hat, rarity, ability, and flags but keeps identity fields', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    await user.selectOptions(screen.getByTestId('aether-forge-frame'), 'glitchMatrix');
    await user.selectOptions(screen.getByTestId('aether-forge-rarity'), 'glitched');
    await user.selectOptions(screen.getByTestId('aether-forge-ability'), 'voidShield');

    await user.click(screen.getByTestId('aether-forge-reset-cosmetics'));

    expect(screen.getByTestId('aether-forge-frame').value).toBe('standard');
    expect(screen.getByTestId('aether-forge-rarity').value).toBe('common');
    expect(screen.getByTestId('aether-forge-ability').value).toBe('none');
    expect(screen.getByDisplayValue('New Entity')).toBeInTheDocument();
  });

  it('brand header reads cardOS and settings reads cardOS_CFG', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByTestId('aether-nav')).toHaveTextContent('cardOS');
    expect(screen.getByTestId('aether-nav')).toHaveTextContent('by GlitchWorks');

    await user.click(screen.getByTestId('aether-settings-open-desktop'));
    expect(screen.getByTestId('aether-modal-settings-panel')).toHaveTextContent('cardOS_CFG');
  });

  const stubFileReader = () => {
    const captured = { onloadend: null };
    vi.stubGlobal('FileReader', class {
      constructor() { this.result = 'data:image/png;base64,FAKE'; }
      set onloadend(fn) { captured.onloadend = fn; }
      readAsDataURL() {}
    });
    return captured;
  };

  const uploadArt = () => {
    const fileInput = document.querySelector('input[type="file"]');
    fireEvent.change(fileInput, {
      target: { files: [new File(['x'], 'art.png', { type: 'image/png' })] },
    });
  };

  it('a late upload applies when no reset happened (control for the reset case)', async () => {
    const user = userEvent.setup();
    const captured = stubFileReader();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    uploadArt();
    act(() => captured.onloadend());

    expect(document.querySelector('img[src="data:image/png;base64,FAKE"]')).not.toBeNull();
    vi.unstubAllGlobals();
  });

  it('reset cosmetics stops a pending upload from restoring artwork', async () => {
    const user = userEvent.setup();
    const captured = stubFileReader();
    render(<App />);
    await user.click(screen.getByTestId('aether-nav-forge'));

    uploadArt();
    await user.click(screen.getByTestId('aether-forge-reset-cosmetics'));
    act(() => captured.onloadend());

    expect(document.querySelector('img[src="data:image/png;base64,FAKE"]')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('switching deck ends an in-progress edit so the other deck is never written', async () => {
    const user = userEvent.setup();
    const { default: defaultDeck } = await import('./default_deck.json');
    localStorage.setItem(
      'aether-decks',
      JSON.stringify({
        activeDeckId: 'default',
        decks: [
          { id: 'default', name: 'MAIN', deckBack: 'standard', cards: defaultDeck },
          { id: 'other', name: 'OTHER', deckBack: 'standard', cards: defaultDeck },
        ],
      }),
    );
    render(<App />);

    await user.click(screen.getByText('The Fool'));
    await user.click(screen.getByTestId('aether-modal-card-edit'));
    expect(screen.getByTestId('aether-forge-edit-banner')).toBeInTheDocument();

    await user.click(screen.getByTestId('aether-nav-dex'));
    await user.selectOptions(screen.getByTestId('aether-deck-select'), 'other');
    await user.click(screen.getByTestId('aether-nav-forge'));

    expect(screen.queryByTestId('aether-forge-edit-banner')).not.toBeInTheDocument();
    const other = JSON.parse(localStorage.getItem('aether-decks')).decks.find((d) => d.id === 'other');
    expect(other.cards.find((c) => c.id === '000').name).toBe('The Fool');
  });

  it('deleting a card removes its Arena placement', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId('aether-nav-arena'));
    await user.click(screen.getByText('The Fool'));
    await user.click(screen.getByText('The Magician'));
    expect(screen.getByTestId('aether-arena-clash')).toBeEnabled();

    await user.click(screen.getByTestId('aether-nav-dex'));
    await user.click(screen.getByText('The Fool'));
    await user.click(screen.getByTestId('aether-modal-card-delete'));
    await user.click(screen.getByTestId('aether-modal-card-delete-confirm'));

    await user.click(screen.getByTestId('aether-nav-arena'));
    expect(screen.getByTestId('aether-arena-clash')).toBeDisabled();
  });
});
