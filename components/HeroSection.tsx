
import React from 'react';
import { ChevronRight, ChefHat, Star, Clock, Menu, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function HeroSection() {
  const featuredDishes = [




    { 
      name: "Juices", 
      image: "/menu/juices.jpg", 
      description: "A selection of freshly squeezed juices made from seasonal fruits, packed with natural flavor and nutrients." ,
      tag: "Chef's Special"

    },
    { 
      name: "Fosesse", 
      image: "/menu/fosesse1.jpg", 
      description: "A hearty Ethiopian dish made with lightly fermented dough, offering a tangy and unique flavor." ,
      tag: "Chef's Special"

    },  
    { 
      name: "Special Salad", 
      image: "/menu/salad2.jpg", 
      description: "A vibrant mix of fresh greens, vegetables, and house dressing, perfect for a light and refreshing meal." ,
      tag: "Chef's Special"

    }

  ];

  return (
    <div className="min-h-screen bg-transparent overflow-hidden">
      {/* Background decorative elements */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-gradient-to-br from-blue-500/20 via-blue-400/10 to-transparent rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3"></div>
        <div className="absolute bottom-0 left-0 w-2/3 h-2/3 bg-gradient-to-tr from-blue-500/20 via-blue-400/10 to-transparent rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3"></div>
      </div>

      <div className="relative">
        {/* Main content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-16 pb-12 md:pb-20">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            {/* Left column - Text content */}
            <div className="space-y-8 animate-fade-in">
              <div className="flex flex-wrap gap-4">
                <div className="inline-flex items-center px-4 py-2 bg-amber-100 rounded-full text-amber-800 text-sm font-medium">
                  <Clock className="w-4 h-4 mr-2" />
                  Open until 10:00 PM
                </div>
                <div className="inline-flex items-center px-4 py-2 bg-green-100 rounded-full text-green-800 text-sm font-medium">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current text-green-600" />
                    ))}
                    <span className="ml-2">4.9</span>
                  </div>
                </div>
              </div>
              
              <h1 className="text-4xl md:text-5xl xl:text-6xl font-bold text-white leading-tight drop-shadow-lg">
              Experience Ethiopian Cuisine
                <span className="block bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 bg-clip-text text-transparent mt-2 animate-pulse">Manyazewal Eshetu Gibi</span>
              </h1>
              
              <p className="text-lg text-white/90 max-w-lg leading-relaxed">
                Discover authentic Ethiopian flavors in a modern setting. Each dish tells a story of tradition, spice, and passion.
              </p>
              
              <div className="flex flex-wrap items-center gap-8">
                <Link href="/menu">
                  <button className="group inline-flex items-center px-8 py-4 bg-gradient-to-r from-amber-600 to-amber-500 text-white rounded-full font-semibold hover:from-amber-700 hover:to-amber-600 transform transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:scale-105 active:scale-95 shadow-lg">
                    <span>View Menu</span>
                    <ArrowRight className="w-5 h-5 ml-2 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </Link>
              
              </div>
            </div>

            {/* Right column - Featured dishes */}
            <div className="relative mt-8 lg:mt-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-slide-up">
                {featuredDishes.map((dish, index) => (
                  <div
                    key={index}
                    className="group bg-gradient-to-br from-white/90 to-white/70 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] border border-white/20"
                  >
                    <div className="relative h-48 sm:h-56 overflow-hidden">
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="w-full h-full object-cover transform transition-all duration-700 group-hover:scale-125 group-hover:brightness-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="absolute top-4 right-4">
                        <span className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-full text-sm font-semibold shadow-lg backdrop-blur-sm border border-white/20">
                          {dish.tag}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 bg-white/50 backdrop-blur-sm">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-amber-600 transition-colors duration-300">
                        {dish.name}
                      </h3>
                      <p className="text-gray-700 text-sm mb-4 line-clamp-2 leading-relaxed">
                        {dish.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <Link href="/menu" className="flex items-center gap-2 group/link">
                          <span className="text-amber-600 font-semibold group-hover/link:text-amber-700 transition-colors">Explore Dish</span>
                          <ChevronRight className="w-5 h-5 text-amber-600 transform transition-all duration-300 group-hover/link:translate-x-2 group-hover/link:scale-110" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroSection;