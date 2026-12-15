/**
 * Word Pals dictionary.
 *
 * Add a word by copying a line into the group with the same letter count.
 *   word   lowercase spelling the child builds
 *   emoji  fallback if the picture cannot load
 *   image  illustrated picture in images/ (about 600px JPEG)
 *   scene  background theme: home, farm, sky, road, garden, water, night, food
 *   say       friendly word, shown to the voice as "Cat!"
 *   pronounce optional respelling when a voice says `say` wrong (lion → "Lye-un")
 *   sound     optional second line after a correct answer (animal or vehicle)
 *
 * Example:
 *   { word: "cat", emoji: "🐱", image: "images/cat.jpg", scene: "home", say: "Cat", sound: "Meow" },
 */

export const WORDS = [
  // --- 3 letters ---
  { word: "cat", emoji: "🐱", image: "images/cat.jpg", scene: "home", say: "Cat", sound: "Meow" },
  { word: "dog", emoji: "🐶", image: "images/dog.jpg", scene: "garden", say: "Dog", sound: "Woof" },
  { word: "sun", emoji: "☀️", image: "images/sun.jpg", scene: "sky", say: "Sun" },
  { word: "hat", emoji: "🎩", image: "images/hat.jpg", scene: "home", say: "Hat" },
  { word: "pig", emoji: "🐷", image: "images/pig.jpg", scene: "farm", say: "Pig", sound: "Oink" },
  { word: "cow", emoji: "🐮", image: "images/cow.jpg", scene: "farm", say: "Cow", sound: "Moo" },
  { word: "bee", emoji: "🐝", image: "images/bee.jpg", scene: "garden", say: "Bee", sound: "Buzz" },
  { word: "bug", emoji: "🐛", image: "images/bug.jpg", scene: "garden", say: "Bug" },
  { word: "box", emoji: "📦", image: "images/box.jpg", scene: "home", say: "Box" },
  { word: "cup", emoji: "🥤", image: "images/cup.jpg", scene: "food", say: "Cup" },
  { word: "car", emoji: "🚗", image: "images/car.jpg", scene: "road", say: "Car", sound: "Vroom" },
  { word: "bus", emoji: "🚌", image: "images/bus.jpg", scene: "road", say: "Bus", sound: "Beep beep" },
  { word: "bed", emoji: "🛏️", image: "images/bed.jpg", scene: "home", say: "Bed" },
  { word: "egg", emoji: "🥚", image: "images/egg.jpg", scene: "farm", say: "Egg" },
  { word: "fox", emoji: "🦊", image: "images/fox.jpg", scene: "garden", say: "Fox" },
  { word: "hen", emoji: "🐔", image: "images/hen.jpg", scene: "farm", say: "Hen", sound: "Cluck" },
  { word: "mom", emoji: "👩", image: "images/mom.jpg", scene: "home", say: "Mom" },
  { word: "dad", emoji: "👨", image: "images/dad.jpg", scene: "home", say: "Dad" },
  { word: "boy", emoji: "👦", image: "images/boy.jpg", scene: "garden", say: "Boy" },
  { word: "toy", emoji: "🧸", image: "images/toy.jpg", scene: "home", say: "Toy" },
  { word: "owl", emoji: "🦉", image: "images/owl.jpg", scene: "night", say: "Owl", sound: "Hoot" },
  { word: "pie", emoji: "🥧", image: "images/pie.jpg", scene: "food", say: "Pie" },
  { word: "ant", emoji: "🐜", image: "images/ant.jpg", scene: "garden", say: "Ant" },
  { word: "key", emoji: "🔑", image: "images/key.jpg", scene: "home", say: "Key" },

  // --- 4 letters ---
  { word: "ball", emoji: "⚽", image: "images/ball.jpg", scene: "garden", say: "Ball" },
  { word: "tree", emoji: "🌳", image: "images/tree.jpg", scene: "garden", say: "Tree" },
  { word: "fish", emoji: "🐟", image: "images/fish.jpg", scene: "water", say: "Fish" },
  { word: "bird", emoji: "🐦", image: "images/bird.jpg", scene: "sky", say: "Bird", sound: "Tweet" },
  { word: "moon", emoji: "🌙", image: "images/moon.jpg", scene: "night", say: "Moon" },
  { word: "star", emoji: "⭐", image: "images/star.jpg", scene: "night", say: "Star" },
  { word: "duck", emoji: "🦆", image: "images/duck.jpg", scene: "water", say: "Duck", sound: "Quack" },
  { word: "frog", emoji: "🐸", image: "images/frog.jpg", scene: "water", say: "Frog", sound: "Ribbit" },
  { word: "bear", emoji: "🧸", image: "images/bear.jpg", scene: "home", say: "Bear" },
  { word: "cake", emoji: "🎂", image: "images/cake.jpg", scene: "food", say: "Cake" },
  { word: "book", emoji: "📖", image: "images/book.jpg", scene: "home", say: "Book" },
  { word: "lion", emoji: "🦁", image: "images/lion.jpg", scene: "garden", say: "Lion", pronounce: "Lye-un", sound: "Roar" },
  { word: "boat", emoji: "⛵", image: "images/boat.jpg", scene: "water", say: "Boat" },
  { word: "rain", emoji: "🌧️", image: "images/rain.jpg", scene: "sky", say: "Rain" },
  { word: "bike", emoji: "🚲", image: "images/bike.jpg", scene: "road", say: "Bike" },
  { word: "baby", emoji: "👶", image: "images/baby.jpg", scene: "home", say: "Baby" },
];
