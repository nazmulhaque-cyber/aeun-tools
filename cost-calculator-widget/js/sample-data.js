/*
 * sample-data.js — Three ready-made calculator presets.
 * Each preset is a complete config object (see calc-core.js for the shape).
 * Works in the browser (window.CCB_PRESETS) and in Node (module.exports).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CCB_PRESETS = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var cleaning = {
    businessName: 'SparkleClean Co.',
    title: 'Home Cleaning Cost Calculator',
    currency: 'USD',
    taxRate: 0,
    taxLabel: 'Tax',
    primaryColor: '#0e7a5f',
    whatsapp: '15551234567',
    email: 'quotes@sparkleclean.example',
    groups: [
      {
        id: 'home-size', label: 'Home size', type: 'radio', defaultOptionId: '2bed',
        options: [
          { id: 'studio', label: 'Studio apartment', price: 90 },
          { id: '1bed', label: '1-bedroom home', price: 120 },
          { id: '2bed', label: '2-bedroom home', price: 150 },
          { id: '3bed', label: '3-bedroom home', price: 190 },
          { id: '4bed', label: '4+ bedroom home', price: 240 }
        ]
      },
      {
        id: 'bedrooms', label: 'Bedrooms', type: 'quantity',
        price: 15, unit: 'bedroom', min: 1, max: 8, step: 1, defaultQty: 2
      },
      {
        id: 'extras', label: 'Extra services', type: 'checkbox',
        options: [
          { id: 'deep', label: 'Deep clean', price: 60, defaultChecked: true },
          { id: 'fridge', label: 'Inside fridge', price: 25, defaultChecked: true },
          { id: 'oven', label: 'Inside oven', price: 30 },
          { id: 'windows', label: 'Interior windows', price: 35 }
        ]
      },
      {
        id: 'frequency', label: 'How often?', type: 'radio', defaultOptionId: 'biweekly',
        options: [
          { id: 'once', label: 'One-time clean', price: 0 },
          { id: 'weekly', label: 'Every week (save $20)', price: -20 },
          { id: 'biweekly', label: 'Every 2 weeks (save $10)', price: -10 },
          { id: 'monthly', label: 'Monthly (save $5)', price: -5 }
        ]
      }
    ]
  };

  var webdesign = {
    businessName: 'PixelForge Studio',
    title: 'Web Design Quote Estimator',
    currency: 'USD',
    taxRate: 0,
    taxLabel: 'Tax',
    primaryColor: '#2563eb',
    whatsapp: '447700900123',
    email: 'hello@pixelforge.example',
    groups: [
      {
        id: 'site-type', label: 'Website type', type: 'radio', defaultOptionId: 'business',
        options: [
          { id: 'landing', label: 'Landing page (1 page)', price: 499 },
          { id: 'business', label: 'Business website (5 pages)', price: 999 },
          { id: 'large', label: 'Large website (10 pages)', price: 1799 }
        ]
      },
      {
        id: 'extra-pages', label: 'Extra pages', type: 'quantity',
        price: 80, unit: 'page', min: 0, max: 50, step: 1, defaultQty: 2
      },
      {
        id: 'addons', label: 'Add-ons', type: 'checkbox',
        options: [
          { id: 'ecommerce', label: 'Online store (e-commerce)', price: 599, defaultChecked: true },
          { id: 'logo', label: 'Logo design', price: 199, defaultChecked: true },
          { id: 'copywriting', label: 'Copywriting (all pages)', price: 249 },
          { id: 'seo', label: 'SEO setup package', price: 349 }
        ]
      },
      {
        id: 'hosting', label: 'Hosting & domain', type: 'quantity',
        price: 120, unit: 'year', min: 0, max: 5, step: 1, defaultQty: 1
      }
    ]
  };

  var construction = {
    businessName: 'BuildRight Contractors',
    title: 'Remodel Cost Estimator',
    currency: 'USD',
    taxRate: 0,
    taxLabel: 'Tax',
    primaryColor: '#b45309',
    whatsapp: '15559876543',
    email: 'estimates@buildright.example',
    groups: [
      {
        id: 'area', label: 'Floor area', type: 'slider',
        pricePerUnit: 150, unit: 'sq ft', min: 100, max: 5000, step: 10, defaultValue: 800
      },
      {
        id: 'grade', label: 'Material grade', type: 'radio', defaultOptionId: 'premium',
        options: [
          { id: 'standard', label: 'Standard (included)', price: 0 },
          { id: 'premium', label: 'Premium upgrade', price: 18000 },
          { id: 'luxury', label: 'Luxury upgrade', price: 42000 }
        ]
      },
      {
        id: 'extras', label: 'Project extras', type: 'checkbox',
        options: [
          { id: 'kitchen', label: 'Kitchen remodel', price: 12500, defaultChecked: true },
          { id: 'bathroom', label: 'Bathroom remodel', price: 8900 },
          { id: 'flooring', label: 'New flooring throughout', price: 6400 },
          { id: 'painting', label: 'Full interior painting', price: 3200, defaultChecked: true }
        ]
      }
    ]
  };

  return {
    cleaning: cleaning,
    webdesign: webdesign,
    construction: construction
  };
});
