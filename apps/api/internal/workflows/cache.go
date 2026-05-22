package workflows

import (
	"fmt"
	"server/utils"
	"time"
)

func workflowListCacheKey(userID string) string {
	return fmt.Sprintf("workflows:%s", userID)
}

func workflowCacheKey(workflowID string) string {
	return fmt.Sprintf("workflow:%s", workflowID)
}

func setCache(key string, value []byte) {
	utils.AppCache.Set(key, value, 5*time.Minute)
}

func getCache(key string) ([]byte, bool) {
	data, found := utils.AppCache.Get(key)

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
	utils.AppCache.Delete(workflowListCacheKey(userID))

	if workflowID != "" {
		utils.AppCache.Delete(workflowCacheKey(workflowID))
	}
}
