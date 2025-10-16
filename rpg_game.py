#!/usr/bin/env python3
"""
Simple RPG Game - The Princess Rescue
A text-based RPG game where you fight monsters, level up, and rescue the princess.
"""

import random
import time
import sys
import json
import os

class UI:
    @staticmethod
    def clear_screen():
        print("\033c", end="")  # Clear terminal
        
    @staticmethod
    def print_header(title):
        print("\033[1;36m" + "=" * 60 + "\033[0m")
        print("\033[1;35m" + f"{title:^60}" + "\033[0m")
        print("\033[1;36m" + "=" * 60 + "\033[0m")
        
    @staticmethod
    def print_section(title):
        print("\033[1;33m" + f"\n{title}" + "\033[0m")
        print("\033[1;33m" + "-" * len(title) + "\033[0m")
        
    @staticmethod
    def print_success(text):
        print("\033[1;32m" + f"✓ {text}" + "\033[0m")
        
    @staticmethod
    def print_error(text):
        print("\033[1;31m" + f"✗ {text}" + "\033[0m")
        
    @staticmethod
    def print_warning(text):
        print("\033[1;33m" + f"⚠ {text}" + "\033[0m")
        
    @staticmethod
    def print_info(text):
        print("\033[1;34m" + f"ℹ {text}" + "\033[0m")
        
    @staticmethod
    def print_menu_item(number, text):
        print(f"\033[1;36m{number}.\033[0m {text}")
        
    @staticmethod
    def progress_bar(current, maximum, width=30, label=""):
        percentage = current / maximum
        filled = int(width * percentage)
        bar = "█" * filled + "░" * (width - filled)
        color = "\033[1;32m" if percentage > 0.7 else "\033[1;33m" if percentage > 0.3 else "\033[1;31m"
        return f"{label}: {color}{bar}\033[0m {current}/{maximum} ({percentage*100:.1f}%)"
        
    @staticmethod
    def slow_print(text, delay=0.03):
        for char in text:
            print(char, end='', flush=True)
            time.sleep(delay)
        print()
        
    @staticmethod
    def display_ascii_art(art_type):
        arts = {
            "dragon": """
                   \033[1;31m
                    __====-_  _-====___
            _--^^^#####//      \\\#####^^^--_
         _-^##########// (    ) \\\##########^-_
        -############//  |\^^/|  \\\############-
      _/############//   (@::@)   \\\############\\_
     /#############((     \\//     ))#############\\
    -###############\\\    (oo)    //###############-
   -#################\\\  / "" \\  //#################-
  -###################\\\/  ()  \\//###################-
 -#---#---#---#---#---#|   ()   |#---#---#---#---#---#-
`-#---#---#---#---#---#-\__  __/-#---#---#---#---#---#-'
 .-#---#---#---#---#---#---#--#---#---#---#---#---#---#.
  -###################/  ()  \\###################-
   -#################/  /""\\  \\#################-
    -###############/  (  )  \\  \\###############-
     -#############/    \\//    \\  \\#############-
       -##########/  /|  ()  |\\  \\  \\##########-
         -######/  / / \\  / \\ \\  \\  \\######-
           -##/  /_/    \\/    \\_\\  \\  \\##-
            -/__/                  \\__\\-
            \033[0m""",
            "castle": """
                   \033[1;35m
                      /\
                     /  \\
                    /____\\
                   /______\\
                  /|      |\\
                 / |      | \\
                /__|______|__\\
               /___|______|___\\
              /____|______|____\\
             /_____|______|_____\\
            /______|______|______\\
           /|____________________|\\
          / |                    | \\
         /__|____________________|__\\
        /___|____________________|___\\
       /____|____________________|____\\
      /_____|____________________|_____\\
     /______|____________________|______\\
    /|______________________________|\\
   / |                              | \\
  /__|______________________________|__\\
 /___|______________________________|___\\
/____|______________________________|____\\
            \033[0m""",
            "sword": """
                   \033[1;37m
                     /| ________________
              O|===|* >________________>
                     \\\
                    \033[0m"""
        }
        if art_type in arts:
            print(arts[art_type])

class Player:
    def __init__(self, name):
        self.name = name
        self.level = 1
        self.health = 100
        self.max_health = 100
        self.attack = 10
        self.defense = 5
        self.experience = 0
        self.experience_to_level = 100
        self.gold = 50
        self.weapon = "Wooden Sword"
        self.armor = "Leather Armor"
        self.inventory = {
            "health_potions": 3,
            "mana_potions": 0
        }
        
    def to_dict(self):
        """Convert player data to dictionary for saving"""
        return {
            "name": self.name,
            "level": self.level,
            "health": self.health,
            "max_health": self.max_health,
            "attack": self.attack,
            "defense": self.defense,
            "experience": self.experience,
            "experience_to_level": self.experience_to_level,
            "gold": self.gold,
            "weapon": self.weapon,
            "armor": self.armor,
            "inventory": self.inventory
        }
        
    @classmethod
    def from_dict(cls, data):
        """Create player from saved data"""
        player = cls(data["name"])
        player.level = data["level"]
        player.health = data["health"]
        player.max_health = data["max_health"]
        player.attack = data["attack"]
        player.defense = data["defense"]
        player.experience = data["experience"]
        player.experience_to_level = data["experience_to_level"]
        player.gold = data["gold"]
        player.weapon = data["weapon"]
        player.armor = data["armor"]
        player.inventory = data["inventory"]
        return player
        
    def display_stats(self):
        UI.print_section(f"🎯 {self.name}'s Character Stats")
        print(f"\033[1;36mLevel:\033[0m {self.level} ⭐")
        print(UI.progress_bar(self.health, self.max_health, 20, "❤️  Health"))
        print(UI.progress_bar(self.experience, self.experience_to_level, 20, "📈 Experience"))
        print(f"\033[1;36mAttack:\033[0m {self.attack} ⚔️")
        print(f"\033[1;36mDefense:\033[0m {self.defense} 🛡️")
        print(f"\033[1;36mGold:\033[0m {self.gold} 💰")
        print(f"\033[1;36mWeapon:\033[0m {self.weapon}")
        print(f"\033[1;36mArmor:\033[0m {self.armor}")
        
    def level_up(self):
        self.level += 1
        self.max_health += 20
        self.health = self.max_health
        self.attack += 5
        self.defense += 3
        self.experience = 0
        self.experience_to_level = self.level * 100
        
        UI.clear_screen()
        UI.print_header("🎉 LEVEL UP! 🎉")
        print(f"\033[1;33mCongratulations! You are now Level {self.level}!\033[0m")
        print(f"\n📊 New Stats:")
        print(f"  ❤️  Max Health: {self.max_health}")
        print(f"  ⚔️  Attack: {self.attack}")
        print(f"  🛡️  Defense: {self.defense}")
        input("\n\033[1;36mPress Enter to continue...\033[0m")
        
    def use_health_potion(self):
        if self.inventory["health_potions"] > 0:
            heal_amount = 30
            self.health = min(self.max_health, self.health + heal_amount)
            self.inventory["health_potions"] -= 1
            UI.print_success(f"Used Health Potion! Restored {heal_amount} HP")
            print(f"Current Health: {self.health}/{self.max_health}")
            print(f"Health Potions remaining: {self.inventory['health_potions']}")
            return True
        else:
            UI.print_error("No Health Potions left!")
            return False

class Enemy:
    def __init__(self, name, level):
        self.name = name
        self.level = level
        self.health = 30 + (level * 10)
        self.max_health = self.health
        self.attack = 5 + (level * 2)
        self.defense = 2 + level
        self.experience_reward = 20 + (level * 10)
        self.gold_reward = 10 + (level * 5)
        
    def display_stats(self):
        UI.print_section(f"👹 {self.name} (Level {self.level})")
        print(UI.progress_bar(self.health, self.max_health, 20, "❤️  Health"))
        print(f"\033[1;31mAttack:\033[0m {self.attack} ⚔️")
        print(f"\033[1;31mDefense:\033[0m {self.defense} 🛡️")

class Game:
    SAVE_FILE = "rpg_save.json"
    
    def __init__(self):
        self.player = None
        self.enemies = [
            ("Goblin", 1),
            ("Orc", 2),
            ("Wolf", 1),
            ("Skeleton", 3),
            ("Dark Knight", 5),
            ("Dragon", 10)
        ]
        self.shop_items = {
            "Iron Sword": {"type": "weapon", "attack": 15, "price": 100},
            "Steel Sword": {"type": "weapon", "attack": 25, "price": 250},
            "Chainmail": {"type": "armor", "defense": 10, "price": 120},
            "Plate Armor": {"type": "armor", "defense": 20, "price": 300},
            "Health Potion": {"type": "consumable", "price": 50}
        }
        
    def save_game(self):
        """Save current game state to file"""
        if self.player:
            save_data = {
                "player": self.player.to_dict(),
                "timestamp": time.time()
            }
            try:
                with open(self.SAVE_FILE, 'w') as f:
                    json.dump(save_data, f, indent=2)
                UI.print_success(f"Game saved successfully!")
                return True
            except Exception as e:
                UI.print_error(f"Failed to save game: {e}")
                return False
        return False
        
    def load_game(self):
        """Load game state from file"""
        if not os.path.exists(self.SAVE_FILE):
            UI.print_error("No saved game found!")
            return False
            
        try:
            with open(self.SAVE_FILE, 'r') as f:
                save_data = json.load(f)
            
            self.player = Player.from_dict(save_data["player"])
            
            # Calculate time since last save
            save_time = save_data.get("timestamp", time.time())
            time_diff = time.time() - save_time
            hours = int(time_diff // 3600)
            minutes = int((time_diff % 3600) // 60)
            
            UI.clear_screen()
            UI.print_header("💾 Game Loaded!")
            UI.print_success(f"Welcome back, {self.player.name}!")
            if hours > 0 or minutes > 0:
                UI.print_info(f"Last saved: {hours}h {minutes}m ago")
            
            self.player.display_stats()
            input("\n\033[1;36mPress Enter to continue...\033[0m")
            return True
            
        except Exception as e:
            UI.print_error(f"Failed to load game: {e}")
            return False
            
    def delete_save(self):
        """Delete saved game file"""
        if os.path.exists(self.SAVE_FILE):
            try:
                os.remove(self.SAVE_FILE)
                UI.print_success("Saved game deleted!")
                return True
            except Exception as e:
                UI.print_error(f"Failed to delete save: {e}")
                return False
        else:
            UI.print_error("No saved game to delete!")
            return False
    
    def create_player(self):
        UI.clear_screen()
        UI.display_ascii_art("sword")
        UI.print_header("🎮 The Princess Rescue RPG 🎮")
        
        # Check for existing save
        if os.path.exists(self.SAVE_FILE):
            UI.print_section("💾 Load Game")
            print("\033[1;33mA saved game was found!\033[0m")
            print("\nChoose an option:")
            UI.print_menu_item(1, "Load Saved Game")
            UI.print_menu_item(2, "Start New Game")
            UI.print_menu_item(3, "Delete Saved Game")
            
            choice = input("\n\033[1;36mEnter your choice (1-3): \033[0m").strip()
            
            if choice == "1":
                if self.load_game():
                    return
                else:
                    UI.print_warning("Failed to load saved game. Starting new game...")
                    time.sleep(2)
            elif choice == "3":
                self.delete_save()
                input("\n\033[1;36mPress Enter to continue...\033[0m")
                self.create_player()
                return
        
        # New game creation
        UI.slow_print("\033[1;33mWelcome, brave adventurer! The kingdom needs your help...\033[0m")
        UI.slow_print("\033[1;33mPrincess Elara has been captured by an ancient dragon!\033[0m")
        UI.slow_print("\033[1;33mYou must grow strong, defeat monsters, and save her!\033[0m")
        
        name = input("\n\033[1;36mEnter your hero's name: \033[0m").strip()
        if not name:
            name = "Hero"
        self.player = Player(name)
        
        UI.print_success(f"Welcome, {name}! Your adventure begins now!")
        time.sleep(2)
        
    def combat(self, enemy):
        UI.clear_screen()
        UI.print_header(f"⚔️  BATTLE ENCOUNTER ⚔️")
        
        if enemy.name == "Dragon":
            UI.display_ascii_art("dragon")
        
        print(f"\033[1;31mA wild {enemy.name} appears!\033[0m")
        
        while self.player.health > 0 and enemy.health > 0:
            print(f"\n\033[1;36m{self.player.name}:\033[0m")
            print(UI.progress_bar(self.player.health, self.player.max_health, 15, "❤️"))
            print(f"\n\033[1;31m{enemy.name}:\033[0m")
            print(UI.progress_bar(enemy.health, enemy.max_health, 15, "❤️"))
            
            UI.print_section("🎯 Combat Actions")
            UI.print_menu_item(1, "⚔️  Attack")
            UI.print_menu_item(2, "💖 Use Health Potion")
            UI.print_menu_item(3, "🏃 Run Away")
            
            choice = input("\n\033[1;36mEnter your choice (1-3): \033[0m").strip()
            
            if choice == "1":
                # Player attacks
                player_damage = max(1, self.player.attack - enemy.defense + random.randint(-2, 2))
                enemy.health -= player_damage
                UI.print_success(f"You attack the {enemy.name} for {player_damage} damage!")
                
                if enemy.health <= 0:
                    UI.print_success(f"You defeated the {enemy.name}!")
                    self.player.experience += enemy.experience_reward
                    self.player.gold += enemy.gold_reward
                    UI.print_info(f"Gained {enemy.experience_reward} experience!")
                    UI.print_info(f"Found {enemy.gold_reward} gold!")
                    
                    if self.player.experience >= self.player.experience_to_level:
                        self.player.level_up()
                    
                    input("\n\033[1;36mPress Enter to continue...\033[0m")
                    return True
                
                # Enemy attacks
                enemy_damage = max(1, enemy.attack - self.player.defense + random.randint(-2, 2))
                self.player.health -= enemy_damage
                UI.print_error(f"The {enemy.name} attacks you for {enemy_damage} damage!")
                
                if self.player.health <= 0:
                    UI.print_error("You have been defeated!")
                    return False
                    
            elif choice == "2":
                if self.player.use_health_potion():
                    # Enemy still attacks
                    enemy_damage = max(1, enemy.attack - self.player.defense + random.randint(-2, 2))
                    self.player.health -= enemy_damage
                    UI.print_error(f"The {enemy.name} attacks you for {enemy_damage} damage!")
                    
                    if self.player.health <= 0:
                        UI.print_error("You have been defeated!")
                        return False
                
            elif choice == "3":
                if random.random() < 0.7:  # 70% chance to escape
                    UI.print_success("You successfully ran away!")
                    input("\n\033[1;36mPress Enter to continue...\033[0m")
                    return True
                else:
                    UI.print_error("You failed to escape!")
                    # Enemy attacks
                    enemy_damage = max(1, enemy.attack - self.player.defense + random.randint(-2, 2))
                    self.player.health -= enemy_damage
                    UI.print_error(f"The {enemy.name} attacks you for {enemy_damage} damage!")
                    
                    if self.player.health <= 0:
                        UI.print_error("You have been defeated!")
                        return False
            else:
                UI.print_error("Invalid choice! Please enter 1, 2, or 3.")
    
    def explore(self):
        UI.clear_screen()
        UI.print_header("🌲 Forest Exploration")
        
        UI.slow_print("\033[1;32mYou venture deep into the enchanted forest...\033[0m")
        time.sleep(1)
        
        # Random encounter
        if random.random() < 0.7:  # 70% chance of combat
            enemy_name, enemy_level = random.choice(self.enemies)
            # Scale enemy level based on player level
            enemy_level = min(enemy_level + (self.player.level - 1), 10)
            enemy = Enemy(enemy_name, enemy_level)
            
            if not self.combat(enemy):
                return False
        else:
            UI.print_info("The forest is peaceful. You find nothing of interest.")
            input("\n\033[1;36mPress Enter to continue...\033[0m")
        
        return True
    
    def visit_shop(self):
        UI.clear_screen()
        UI.print_header("🏪 Blacksmith's Shop")
        
        print(f"\033[1;33m💰 Your gold: {self.player.gold}\033[0m")
        UI.print_section("🛒 Available Items")
        
        items = list(self.shop_items.items())
        for i, (item_name, item_data) in enumerate(items, 1):
            price = item_data["price"]
            if item_data["type"] == "weapon":
                attack = item_data["attack"]
                print(f"\033[1;36m{i}.\033[0m {item_name} - \033[1;33m{price} gold\033[0m (⚔️ +{attack} Attack)")
            elif item_data["type"] == "armor":
                defense = item_data["defense"]
                print(f"\033[1;36m{i}.\033[0m {item_name} - \033[1;33m{price} gold\033[0m (🛡️ +{defense} Defense)")
            else:
                print(f"\033[1;36m{i}.\033[0m {item_name} - \033[1;33m{price} gold\033[0m")
        
        print(f"\033[1;36m{len(items) + 1}.\033[0m Leave Shop")
        
        try:
            choice = int(input("\n\033[1;36mChoose an item to buy: \033[0m"))
            if 1 <= choice <= len(items):
                item_name, item_data = items[choice - 1]
                
                if self.player.gold >= item_data["price"]:
                    self.player.gold -= item_data["price"]
                    
                    if item_data["type"] == "weapon":
                        self.player.weapon = item_name
                        self.player.attack = 10 + item_data["attack"]
                        UI.print_success(f"Equipped {item_name}!")
                    elif item_data["type"] == "armor":
                        self.player.armor = item_name
                        self.player.defense = 5 + item_data["defense"]
                        UI.print_success(f"Equipped {item_name}!")
                    elif item_data["type"] == "consumable":
                        self.player.inventory["health_potions"] += 1
                        UI.print_success(f"Purchased {item_name}!")
                        
                    print(f"\033[1;33m💰 Remaining gold: {self.player.gold}\033[0m")
                else:
                    UI.print_error("Not enough gold!")
            elif choice == len(items) + 1:
                return
            else:
                UI.print_error("Invalid choice!")
        except ValueError:
            UI.print_error("Please enter a valid number!")
        
        input("\n\033[1;36mPress Enter to continue...\033[0m")
    
    def check_princess_rescue(self):
        if self.player.level >= 5 and self.player.attack >= 30:
            UI.clear_screen()
            UI.display_ascii_art("castle")
            UI.print_header("🏰 Final Battle")
            
            UI.slow_print("\033[1;35mYou approach the Dragon's Lair at the mountain peak...\033[0m")
            time.sleep(2)
            UI.slow_print("\033[1;31mThe mighty Ancient Dragon guards Princess Elara!\033[0m")
            time.sleep(1)
            
            dragon = Enemy("Ancient Dragon", 10)
            dragon.health = 200
            dragon.max_health = 200
            dragon.attack = 25
            dragon.defense = 15
            
            if self.combat(dragon):
                UI.clear_screen()
                UI.print_header("🎉 VICTORY! 🎉")
                UI.display_ascii_art("castle")
                
                UI.slow_print("\033[1;32m\nYou have defeated the Ancient Dragon!\033[0m")
                UI.slow_print("\033[1;35mPrincess Elara is safe and free!\033[0m")
                UI.slow_print(f"\033[1;33mThe kingdom celebrates {self.player.name}, the legendary hero!\033[0m")
                
                UI.print_section("🏆 Final Stats")
                self.player.display_stats()
                
                # Delete save file after winning
                if os.path.exists(self.SAVE_FILE):
                    os.remove(self.SAVE_FILE)
                
                return True
            else:
                return False
        return False
    
    def main_menu(self):
        while True:
            UI.clear_screen()
            UI.print_header(f"🎮 The Princess Rescue")
            print(f"\033[1;35mAdventurer: {self.player.name}\033[0m")
            
            UI.print_section("🗺️  Main Menu")
            UI.print_menu_item(1, "🌲 Explore Forest")
            UI.print_menu_item(2, "📊 View Character Stats")
            UI.print_menu_item(3, "🏪 Visit Shop")
            UI.print_menu_item(4, "💤 Rest (Restore Health)")
            UI.print_menu_item(5, "💾 Save Game")
            UI.print_menu_item(6, "🚪 Quit Game")
            
            choice = input("\n\033[1;36mEnter your choice (1-6): \033[0m").strip()
            
            if choice == "1":
                if not self.explore():
                    UI.print_error("Game Over!")
                    break
                
                # Check if player can rescue princess
                if self.check_princess_rescue():
                    break
                    
            elif choice == "2":
                UI.clear_screen()
                self.player.display_stats()
                UI.print_section("🎒 Inventory")
                print(f"  💖 Health Potions: {self.player.inventory['health_potions']}")
                input("\n\033[1;36mPress Enter to continue...\033[0m")
                
            elif choice == "3":
                self.visit_shop()
                
            elif choice == "4":
                UI.clear_screen()
                old_health = self.player.health
                self.player.health = self.player.max_health
                UI.print_success("You rest and recover your health!")
                print(f"💖 Health restored: {old_health} → {self.player.health}")
                input("\n\033[1;36mPress Enter to continue...\033[0m")
                
            elif choice == "5":
                if self.save_game():
                    input("\n\033[1;36mPress Enter to continue...\033[0m")
                
            elif choice == "6":
                # Ask if player wants to save before quitting
                UI.print_section("🚪 Quit Game")
                print("Would you like to save before quitting?")
                UI.print_menu_item(1, "Save and Quit")
                UI.print_menu_item(2, "Quit without Saving")
                UI.print_menu_item(3, "Cancel")
                
                quit_choice = input("\n\033[1;36mEnter your choice (1-3): \033[0m").strip()
                
                if quit_choice == "1":
                    if self.save_game():
                        UI.print_info("Thanks for playing!")
                        break
                elif quit_choice == "2":
                    UI.print_info("Thanks for playing!")
                    break
                # If choice is 3 or invalid, continue the game
                
            else:
                UI.print_error("Invalid choice! Please enter 1-6.")
                input("\n\033[1;36mPress Enter to continue...\033[0m")
    
    def run(self):
        self.create_player()
        self.main_menu()

if __name__ == "__main__":
    game = Game()
    game.run()