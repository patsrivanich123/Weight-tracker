/*
 * storage.js — data access layer for Weight Tracker.
 *
 * This is the ONLY file that talks to the underlying data store. The rest of
 * the app uses the `Store` interface below and never touches localStorage
 * directly. To add cloud sync later (see README), reimplement these same
 * methods against an API/database — the UI won't need to change.
 *
 * Interface:
 *   Store.getProfiles()            -> { me: {name}, her: {name} }
 *   Store.setProfileName(id, name)
 *   Store.getEntries(profileId)    -> [entry, ...] sorted oldest->newest
 *   Store.addEntry(profileId, data)-> entry
 *   Store.updateEntry(id, data)    -> entry | null
 *   Store.deleteEntry(id)
 *   Store.exportAll()              -> full data object
 *   Store.importAll(obj)           -> boolean
 *
 * entry = { id, profile, weight (kg, number), date ("YYYY-MM-DD"),
 *           timeOfDay ("morning"|"afternoon"|"evening"), createdAt (ISO) }
 */
(function (global) {
  "use strict";

  var KEY = "weight-tracker:v1";
  var SCHEMA_VERSION = 1;

  // Order used to sort same-day entries and to place them on the time axis.
  var TOD_ORDER = { morning: 0, afternoon: 1, evening: 2 };

  function defaultData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      profiles: { me: { name: "Me" }, her: { name: "Her" } },
      entries: []
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultData();
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || !Array.isArray(data.entries)) {
        return defaultData();
      }
      if (!data.profiles) data.profiles = defaultData().profiles;
      return data;
    } catch (e) {
      console.warn("Could not read saved data, starting fresh.", e);
      return defaultData();
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Sort oldest -> newest using date + time-of-day as a tiebreaker.
  function sortEntries(entries) {
    return entries.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (TOD_ORDER[a.timeOfDay] || 0) - (TOD_ORDER[b.timeOfDay] || 0);
    });
  }

  var Store = {
    TOD_ORDER: TOD_ORDER,

    getProfiles: function () {
      return load().profiles;
    },

    setProfileName: function (id, name) {
      var data = load();
      if (data.profiles[id]) {
        data.profiles[id].name = name;
        save(data);
      }
    },

    getEntries: function (profileId) {
      var data = load();
      return sortEntries(data.entries.filter(function (e) {
        return e.profile === profileId;
      }));
    },

    addEntry: function (profileId, input) {
      var data = load();
      var entry = {
        id: uid(),
        profile: profileId,
        weight: Number(input.weight),
        date: input.date,
        timeOfDay: input.timeOfDay,
        createdAt: new Date().toISOString()
      };
      data.entries.push(entry);
      save(data);
      return entry;
    },

    updateEntry: function (id, input) {
      var data = load();
      var found = null;
      data.entries.forEach(function (e) {
        if (e.id === id) {
          e.weight = Number(input.weight);
          e.date = input.date;
          e.timeOfDay = input.timeOfDay;
          found = e;
        }
      });
      if (found) save(data);
      return found;
    },

    deleteEntry: function (id) {
      var data = load();
      data.entries = data.entries.filter(function (e) { return e.id !== id; });
      save(data);
    },

    exportAll: function () {
      return load();
    },

    importAll: function (obj) {
      if (!obj || !Array.isArray(obj.entries)) return false;
      var data = defaultData();
      data.entries = obj.entries;
      if (obj.profiles) data.profiles = obj.profiles;
      save(data);
      return true;
    }
  };

  global.Store = Store;
})(window);
