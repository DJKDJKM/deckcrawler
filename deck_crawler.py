"""
Deck Crawler - A deck-building roguelike inspired by Slay the Spire
Key differences: Element system, combo mechanics, and persistent upgrades
"""

import random
from typing import List, Dict, Optional
from dataclasses import dataclass, field
from enum import Enum

class Element(Enum):
    FIRE = "fire"
    ICE = "ice"
    LIGHTNING = "lightning"
    NATURE = "nature"
    SHADOW = "shadow"

class CardType(Enum):
    ATTACK = "attack"
    SKILL = "skill"
    POWER = "power"

@dataclass
class Card:
    name: str
    card_type: CardType
    cost: int
    element: Optional[Element] = None
    damage: int = 0
    block: int = 0
    draw: int = 0
    description: str = ""
    combo_bonus: Dict[Element, str] = field(default_factory=dict)

    def __str__(self):
        elem = f"[{self.element.value.upper()}]" if self.element else ""
        return f"{self.name} {elem} ({self.cost} energy) - {self.description}"

@dataclass
class Enemy:
    name: str
    hp: int
    max_hp: int
    next_action: str = "attack"
    next_damage: int = 0
    block: int = 0

    def choose_action(self):
        actions = ["attack", "attack", "defend", "special"]
        self.next_action = random.choice(actions)
        if self.next_action == "attack":
            self.next_damage = random.randint(4, 10)
        elif self.next_action == "special":
            self.next_damage = random.randint(12, 18)

@dataclass
class Player:
    hp: int = 75
    max_hp: int = 75
    block: int = 0
    energy: int = 3
    max_energy: int = 3
    deck: List[Card] = field(default_factory=list)
    hand: List[Card] = field(default_factory=list)
    discard_pile: List[Card] = field(default_factory=list)
    draw_pile: List[Card] = field(default_factory=list)
    gold: int = 100
    elements_played: List[Element] = field(default_factory=list)

class Game:
    def __init__(self):
        self.player = Player()
        self.current_enemy: Optional[Enemy] = None
        self.floor = 1
        self.combat_active = False
        self.setup_starter_deck()

    def setup_starter_deck(self):
        """Create starter deck with elemental theme"""
        starter_cards = [
            Card("Strike", CardType.ATTACK, 1, Element.FIRE, damage=6, description="Deal 6 damage"),
            Card("Strike", CardType.ATTACK, 1, Element.FIRE, damage=6, description="Deal 6 damage"),
            Card("Strike", CardType.ATTACK, 1, Element.FIRE, damage=6, description="Deal 6 damage"),
            Card("Strike", CardType.ATTACK, 1, Element.FIRE, damage=6, description="Deal 6 damage"),
            Card("Defend", CardType.SKILL, 1, Element.ICE, block=5, description="Gain 5 block"),
            Card("Defend", CardType.SKILL, 1, Element.ICE, block=5, description="Gain 5 block"),
            Card("Defend", CardType.SKILL, 1, Element.ICE, block=5, description="Gain 5 block"),
            Card("Defend", CardType.SKILL, 1, Element.ICE, block=5, description="Gain 5 block"),
            Card("Lightning Bolt", CardType.ATTACK, 1, Element.LIGHTNING, damage=4, draw=1,
                 description="Deal 4 damage. Draw 1 card"),
            Card("Nature's Embrace", CardType.SKILL, 2, Element.NATURE, block=8,
                 description="Gain 8 block. Heal 2 HP"),
        ]
        self.player.deck = starter_cards.copy()

    def start_combat(self, enemy: Enemy):
        """Initialize combat"""
        self.current_enemy = enemy
        self.combat_active = True
        self.player.draw_pile = self.player.deck.copy()
        random.shuffle(self.player.draw_pile)
        self.player.discard_pile = []
        self.player.hand = []
        self.player.block = 0
        self.player.elements_played = []
        self.draw_cards(5)
        enemy.choose_action()

    def draw_cards(self, num: int):
        """Draw cards from draw pile"""
        for _ in range(num):
            if not self.player.draw_pile:
                self.player.draw_pile = self.player.discard_pile.copy()
                self.player.discard_pile = []
                random.shuffle(self.player.draw_pile)
            if self.player.draw_pile:
                self.player.hand.append(self.player.draw_pile.pop())

    def play_card(self, card_index: int) -> bool:
        """Play a card from hand"""
        if card_index >= len(self.player.hand):
            return False

        card = self.player.hand[card_index]

        if card.cost > self.player.energy:
            print("Not enough energy!")
            return False

        self.player.energy -= card.cost

        # Track elements for combo system
        if card.element:
            self.player.elements_played.append(card.element)

        # Check for combo bonus
        combo_multiplier = 1.0
        if len(self.player.elements_played) >= 2:
            if self.player.elements_played[-1] != self.player.elements_played[-2]:
                combo_multiplier = 1.5
                print("COMBO! 50% bonus damage!")

        # Apply card effects
        if card.damage > 0:
            total_damage = int(card.damage * combo_multiplier)
            self.deal_damage_to_enemy(total_damage)

        if card.block > 0:
            self.player.block += card.block
            print(f"Gained {card.block} block (total: {self.player.block})")

        if card.draw > 0:
            self.draw_cards(card.draw)

        if card.name == "Nature's Embrace":
            self.player.hp = min(self.player.hp + 2, self.player.max_hp)
            print("Healed 2 HP")

        self.player.hand.pop(card_index)
        self.player.discard_pile.append(card)
        return True

    def deal_damage_to_enemy(self, damage: int):
        """Deal damage to current enemy"""
        actual_damage = max(0, damage - self.current_enemy.block)
        self.current_enemy.block = max(0, self.current_enemy.block - damage)
        self.current_enemy.hp -= actual_damage
        print(f"Dealt {actual_damage} damage to {self.current_enemy.name}")

    def enemy_turn(self):
        """Execute enemy action"""
        enemy = self.current_enemy
        print(f"\n{enemy.name}'s turn:")

        if enemy.next_action == "attack":
            damage = max(0, enemy.next_damage - self.player.block)
            self.player.block = max(0, self.player.block - enemy.next_damage)
            self.player.hp -= damage
            print(f"{enemy.name} attacks for {damage} damage!")
        elif enemy.next_action == "defend":
            enemy.block += 8
            print(f"{enemy.name} gains 8 block!")
        elif enemy.next_action == "special":
            damage = max(0, enemy.next_damage - self.player.block)
            self.player.block = max(0, self.player.block - enemy.next_damage)
            self.player.hp -= damage
            print(f"{enemy.name} uses special attack for {damage} damage!")

        enemy.choose_action()

    def end_turn(self):
        """End player turn"""
        # Discard hand
        self.player.discard_pile.extend(self.player.hand)
        self.player.hand = []

        # Enemy turn
        self.enemy_turn()

        # Check if combat ended
        if self.current_enemy.hp <= 0:
            self.win_combat()
            return
        if self.player.hp <= 0:
            self.game_over()
            return

        # Start new turn
        self.player.block = 0
        self.current_enemy.block = 0
        self.player.energy = self.player.max_energy
        self.player.elements_played = []
        self.draw_cards(5)

    def win_combat(self):
        """Handle combat victory"""
        print(f"\n{self.current_enemy.name} defeated!")
        reward_gold = random.randint(20, 40)
        self.player.gold += reward_gold
        print(f"Gained {reward_gold} gold!")
        self.combat_active = False
        self.show_card_rewards()

    def show_card_rewards(self):
        """Offer card rewards"""
        print("\nChoose a card reward:")
        rewards = self.generate_card_rewards()
        for i, card in enumerate(rewards):
            print(f"{i+1}. {card}")
        print("4. Skip")

    def generate_card_rewards(self) -> List[Card]:
        """Generate 3 random card rewards"""
        all_cards = [
            Card("Inferno", CardType.ATTACK, 2, Element.FIRE, damage=12,
                 description="Deal 12 damage"),
            Card("Frost Shield", CardType.SKILL, 1, Element.ICE, block=8,
                 description="Gain 8 block"),
            Card("Chain Lightning", CardType.ATTACK, 1, Element.LIGHTNING, damage=7,
                 description="Deal 7 damage to enemy"),
            Card("Thunderstrike", CardType.ATTACK, 2, Element.LIGHTNING, damage=10, draw=2,
                 description="Deal 10 damage. Draw 2 cards"),
            Card("Shadow Step", CardType.SKILL, 0, Element.SHADOW, draw=2,
                 description="Draw 2 cards"),
            Card("Fireball", CardType.ATTACK, 2, Element.FIRE, damage=14,
                 description="Deal 14 damage"),
            Card("Blizzard", CardType.ATTACK, 3, Element.ICE, damage=8, block=8,
                 description="Deal 8 damage. Gain 8 block"),
            Card("Overgrowth", CardType.POWER, 2, Element.NATURE,
                 description="Heal 3 HP at start of each turn"),
        ]
        return random.sample(all_cards, 3)

    def game_over(self):
        """Handle player death"""
        print("\n=== GAME OVER ===")
        print(f"You reached floor {self.floor}")
        self.combat_active = False

    def display_combat_state(self):
        """Show current combat information"""
        print("\n" + "="*50)
        print(f"Floor {self.floor}")
        print(f"HP: {self.player.hp}/{self.player.max_hp} | Block: {self.player.block} | Energy: {self.player.energy}/{self.player.max_energy}")
        print(f"\n{self.current_enemy.name}: HP {self.current_enemy.hp}/{self.current_enemy.max_hp} | Block: {self.current_enemy.block}")
        print(f"Intent: {self.current_enemy.next_action}", end="")
        if self.current_enemy.next_damage > 0:
            print(f" ({self.current_enemy.next_damage} damage)")
        else:
            print()
        print("\nHand:")
        for i, card in enumerate(self.player.hand):
            print(f"{i+1}. {card}")
        print("="*50)

def play_game():
    """Main game loop"""
    game = Game()
    print("Welcome to DECK CRAWLER!")
    print("A roguelike deck-builder with elemental combos\n")

    # Start first combat
    enemy = Enemy("Goblin Scout", 35, 35)
    game.start_combat(enemy)

    while game.combat_active and game.player.hp > 0:
        game.display_combat_state()

        action = input("\nAction (card number to play, 'e' to end turn): ").strip().lower()

        if action == 'e':
            game.end_turn()
        elif action.isdigit():
            card_index = int(action) - 1
            game.play_card(card_index)
        else:
            print("Invalid action!")

if __name__ == "__main__":
    play_game()
