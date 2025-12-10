// Nano Banana Pro API 调用封装
class NanoBananaAPI {
    constructor() {
        this.baseUrl = 'https://api.kie.ai/api/v1/jobs';
        this.apiKey = '';
        this.taskTimeout = 300000; // 5分钟超时
        this.retryCount = 3; // 重试次数
        this.pollingIntervals = [2000, 3000, 5000]; // 轮询间隔：开始2秒，然后3秒，最后5秒
    }

    // 设置API密钥
    setApiKey(apiKey) {
        if (!Utils.validateApiKey(apiKey)) {
            throw new Error('API密钥格式不正确');
        }
        this.apiKey = apiKey;
        Utils.Storage.set('nano_banana_api_key', apiKey);
    }

    // 获取API密钥
    getApiKey() {
        if (!this.apiKey) {
            this.apiKey = Utils.Storage.get('nano_banana_api_key', '');
        }
        return this.apiKey;
    }

    // 清除API密钥
    clearApiKey() {
        this.apiKey = '';
        Utils.Storage.remove('nano_banana_api_key');
    }

    // 创建生成任务
    async createTask(prompt, options = {}) {
        const apiKey = this.getApiKey();
        if (!apiKey) {
            throw new Error('请先设置API密钥');
        }

        // 构建请求参数
        const requestData = {
            model: 'nano-banana-pro',
            input: {
                prompt,
                image_input: [],
                aspect_ratio: options.aspectRatio || '3:4',
                resolution: options.resolution || '2K',
                output_format: options.format || 'png'
            }
        };

        console.log('创建API任务:', { apiKey: apiKey.substring(0, 10) + '...', requestData });

        // 添加回调URL（如果提供）
        if (options.callbackUrl) {
            requestData.callBackUrl = options.callbackUrl;
        }

        try {
            const response = await fetch(`${this.baseUrl}/createTask`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            const data = await response.json();

            console.log('API创建任务响应:', data);

            if (data.code !== 200) {
                throw new Error(this.getErrorMessage(data.code, data.msg));
            }

            return data.data.taskId;

        } catch (error) {
            console.error('创建任务失败:', error);
            // 检查是否是CORS错误
            if (error.message.includes('CORS') || error.message.includes('Access-Control')) {
                throw new Error('网络错误：可能存在CORS限制。请检查服务器配置或使用CORS代理。');
            }
            throw error;
        }
    }

    // 查询任务状态
    async queryTask(taskId) {
        const apiKey = this.getApiKey();
        if (!apiKey) {
            throw new Error('请先设置API密钥');
        }

        try {
            const response = await fetch(`${this.baseUrl}/recordInfo?taskId=${taskId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${apiKey}`
                }
            });
            const data = await response.json();

            console.log('API查询任务响应:', data);

            if (data.code !== 200) {
                throw new Error(this.getErrorMessage(data.code, data.msg));
            }

            return {
                taskId: data.data.taskId,
                state: data.data.state,
                resultUrls: data.data.resultJson ? JSON.parse(data.data.resultJson).resultUrls : [],
                failCode: data.data.failCode,
                failMsg: data.data.failMsg,
                costTime: data.data.costTime,
                completeTime: data.data.completeTime,
                createTime: data.data.createTime
            };

        } catch (error) {
            console.error('查询任务状态失败:', error);
            throw error;
        }
    }

    // 轮询任务状态直到完成
    async pollTask(taskId, onUpdate = null) {
        let pollIntervalIndex = 0;
        let attempts = 0;
        const maxAttempts = Math.floor(this.taskTimeout / 1000); // 最多尝试5分钟

        while (attempts < maxAttempts) {
            try {
                const result = await this.queryTask(taskId);

                // 更新进度
                if (onUpdate) {
                    onUpdate(result);
                }

                // 检查任务状态
                if (result.state === 'success') {
                    return result;
                } else if (result.state === 'fail') {
                    throw new Error(result.failMsg || '任务失败');
                }

                // 等待下一次轮询
                const interval = this.pollingIntervals[Math.min(pollIntervalIndex, this.pollingIntervals.length - 1)];
                await this.sleep(interval);

                // 逐渐增加轮询间隔
                if (attempts % 5 === 0 && pollIntervalIndex < this.pollingIntervals.length - 1) {
                    pollIntervalIndex++;
                }

                attempts++;

            } catch (error) {
                // 如果是网络错误，可以重试
                if (attempts < this.retryCount) {
                    await this.sleep(2000);
                    attempts++;
                    continue;
                }
                throw error;
            }
        }

        throw new Error('任务超时');
    }

    // 生成图片（完整流程）
    async generateImage(prompt, options = {}) {
        let taskId;
        let attempts = 0;

        // 创建任务（支持重试）
        while (attempts <= this.retryCount) {
            try {
                taskId = await this.createTask(prompt, options);
                break;
            } catch (error) {
                attempts++;
                if (attempts > this.retryCount) {
                    throw error;
                }
                await this.sleep(1000);
            }
        }

        // 轮询任务状态
        return await this.pollTask(taskId, options.onUpdate);
    }

    // 获取错误信息
    getErrorMessage(code, message) {
        const errorMessages = {
            400: '请求参数错误',
            401: 'API密钥无效，请检查您的密钥',
            402: '账户余额不足',
            404: '资源未找到',
            422: '参数验证失败',
            429: '请求过于频繁，请稍后再试',
            500: '服务器内部错误'
        };

        return errorMessages[code] || message || '未知错误';
    }

    // 睡眠函数
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // 测试API连接
    async testConnection() {
        try {
            const taskId = await this.createTask('Test image', {
                resolution: '1K',
                aspectRatio: '1:1'
            });
            return true;
        } catch (error) {
            console.error('API连接测试失败:', error);
            return false;
        }
    }

    // 获取账户信息（如果API支持）
    async getAccountInfo() {
        // 注意：根据API文档，当前版本没有提供账户信息查询接口
        // 这里留作未来扩展
        return null;
    }
}

// 任务管理器
class TaskManager {
    constructor() {
        this.tasks = new Map();
        this.api = new NanoBananaAPI();
    }

    // 创建新任务
    async createTask(scene, title, options = {}) {
        // 生成提示词
        const prompt = window.promptGenerator.generate(scene, title);

        // 创建唯一任务ID
        const localTaskId = Utils.generateId();

        // 保存任务信息
        const taskInfo = {
            id: localTaskId,
            scene,
            title,
            prompt,
            options,
            status: 'creating',
            createdAt: Date.now(),
            result: null
        };

        this.tasks.set(localTaskId, taskInfo);

        // 保存到本地存储
        this.saveToHistory(taskInfo);

        try {
            // 创建API任务
            const apiTaskId = await this.api.createTask(prompt, {
                aspectRatio: options.aspectRatio || '3:4',
                resolution: options.resolution || '2K',
                format: options.format || 'png'
            });

            taskInfo.apiTaskId = apiTaskId;
            taskInfo.status = 'processing';

            // 更新内存中的任务状态
            this.tasks.set(localTaskId, taskInfo);
            // 更新历史记录中的状态
            this.updateHistory(localTaskId);

            // 开始轮询
            this.startPolling(localTaskId, apiTaskId, options);

            return localTaskId;

        } catch (error) {
            taskInfo.status = 'failed';
            taskInfo.error = error.message;
            this.tasks.set(localTaskId, taskInfo);
            // 更新历史记录中的状态
            this.updateHistory(localTaskId);
            throw error;
        }
    }

    // 开始轮询任务状态
    async startPolling(localTaskId, apiTaskId, options = {}) {
        try {
            const result = await this.api.pollTask(apiTaskId, (update) => {
                this.updateTaskStatus(localTaskId, update);
                if (options.onUpdate) {
                    options.onUpdate({
                        localTaskId,
                        ...update
                    });
                }
            });

            // 任务成功
            const taskInfo = this.tasks.get(localTaskId);
            taskInfo.status = 'completed';
            taskInfo.result = result;
            taskInfo.completedAt = Date.now();
            this.tasks.set(localTaskId, taskInfo);

            // 更新历史记录
            this.updateHistory(localTaskId);

            if (options.onSuccess) {
                options.onSuccess(result);
            }

        } catch (error) {
            // 任务失败
            const taskInfo = this.tasks.get(localTaskId);
            taskInfo.status = 'failed';
            taskInfo.error = error.message;
            this.tasks.set(localTaskId, taskInfo);

            // 更新历史记录
            this.updateHistory(localTaskId);

            if (options.onError) {
                options.onError(error);
            }
        }
    }

    // 更新任务状态
    updateTaskStatus(taskId, result) {
        const taskInfo = this.tasks.get(taskId);
        if (taskInfo) {
            taskInfo.lastUpdate = result;
            this.tasks.set(taskId, taskInfo);
        }
    }

    // 获取任务信息
    getTask(taskId) {
        return this.tasks.get(taskId);
    }

    // 获取所有任务
    getAllTasks() {
        return Array.from(this.tasks.values());
    }

    // 取消任务
    cancelTask(taskId) {
        const taskInfo = this.tasks.get(taskId);
        if (taskInfo && (taskInfo.status === 'creating' || taskInfo.status === 'processing')) {
            taskInfo.status = 'cancelled';
            this.tasks.set(taskId, taskInfo);
            this.updateHistory(taskId);
        }
    }

    // 保存到历史记录
    saveToHistory(taskInfo) {
        const history = Utils.Storage.get('generation_history', []);
        history.unshift({
            id: taskInfo.id,
            scene: taskInfo.scene,
            title: taskInfo.title,
            createdAt: taskInfo.createdAt,
            status: taskInfo.status,
            result: taskInfo.result,
            error: taskInfo.error
        });

        // 最多保留50条历史记录
        if (history.length > 50) {
            history.splice(50);
        }

        Utils.Storage.set('generation_history', history);
    }

    // 更新历史记录
    updateHistory(taskId) {
        const taskInfo = this.tasks.get(taskId);
        const history = Utils.Storage.get('generation_history', []);
        const index = history.findIndex(item => item.id === taskId);

        if (index !== -1) {
            // 更新现有记录
            history[index].status = taskInfo.status;
            history[index].result = taskInfo.result;
            history[index].error = taskInfo.error;
            if (taskInfo.completedAt) {
                history[index].completedAt = taskInfo.completedAt;
            }
        } else {
            // 添加新记录
            history.unshift({
                id: taskInfo.id,
                scene: taskInfo.scene,
                title: taskInfo.title,
                createdAt: taskInfo.createdAt,
                status: taskInfo.status,
                result: taskInfo.result,
                error: taskInfo.error,
                completedAt: taskInfo.completedAt
            });
        }

        // 最多保留50条历史记录
        if (history.length > 50) {
            history.splice(50);
        }

        Utils.Storage.set('generation_history', history);
        console.log('历史记录已更新:', { taskId, status: taskInfo.status });
    }

    // 获取历史记录
    getHistory() {
        return Utils.Storage.get('generation_history', []);
    }

    // 清除历史记录
    clearHistory() {
        Utils.Storage.remove('generation_history');
    }
}

// 创建全局实例
window.nanoBananaAPI = new NanoBananaAPI();
window.taskManager = new TaskManager();