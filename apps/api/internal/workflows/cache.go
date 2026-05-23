package workflows

import (
	"fmt"
	"sync"
	"time"
)

type CacheItem struct {
	Value      interface{}
	Expiration int64
}

type Cache struct {
	items map[string]*CacheItem
	mu    sync.RWMutex
}

var WorkflowCache = NewCache()

const cacheTTL = 5 * time.Minute

func NewCache() *Cache {
	cache := &Cache{
		items: make(map[string]*CacheItem),
	}

	go cache.cleanupLoop()

	return cache
}

func workflowListCacheKey(userID string) string {
	return fmt.Sprintf("workflows:%s", userID)
}

func workflowCacheKey(workflowID string) string {
	return fmt.Sprintf("workflow:%s", workflowID)
}

func (c *Cache) Set(key string, value interface{}, duration time.Duration) {
	var expiration int64

	if duration > 0 {
		expiration = time.Now().
			Add(duration).
			UnixNano()
	}

	c.mu.Lock()
	defer c.mu.Unlock()

	c.items[key] = &CacheItem{
		Value:      value,
		Expiration: expiration,
	}
}

func (c *Cache) Get(key string) (interface{}, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()

	item, found := c.items[key]

	if !found {
		return nil, false
	}

	if item.Expiration > 0 &&
		time.Now().UnixNano() > item.Expiration {
		return nil, false
	}

	return item.Value, true
}

func (c *Cache) Delete(key string) {
	c.mu.Lock()
	defer c.mu.Unlock()

	delete(c.items, key)
}

func setCache(key string, value []byte) {
	WorkflowCache.Set(key, value, cacheTTL)
}

func getCache(key string) ([]byte, bool) {
	data, found := WorkflowCache.Get(key)

	if !found {
		return nil, false
	}

	bytes, ok := data.([]byte)

	if !ok {
		return nil, false
	}

	return bytes, true
}

func clearWorkflowCaches(userID string, workflowID string) {
	WorkflowCache.Delete(workflowListCacheKey(userID))

	if workflowID != "" {
		WorkflowCache.Delete(workflowCacheKey(workflowID))
	}
}

func (c *Cache) cleanupLoop() {
	ticker := time.NewTicker(time.Minute)

	defer ticker.Stop()

	for range ticker.C {
		now := time.Now().UnixNano()

		c.mu.Lock()

		for key, item := range c.items {
			if item.Expiration > 0 &&
				now > item.Expiration {
				delete(c.items, key)
			}
		}

		c.mu.Unlock()
	}
}
