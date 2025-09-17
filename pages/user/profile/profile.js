import { baseUrl } from '../../../utils/api';
Page({
    data: {
        baseUrl: baseUrl,
        adminInfo: null,
        isAdmin: false,
        showBaseInfo: false,
        showMaterialList: false,
        materialList: [],
        showAuthModal: false,
        code:null,
        isEditingNickname: false, // 是否正在编辑昵称
        tempNickname: '' // 临时存储修改的昵称
    },

    onLoad() {
        wx.login({
        success: (res) => {
            this.setData({
                code:res.code
            })
            console.log("onload中获取的code为：",res.code)
        },
        })
        // 检查本地存储中是否有登录信息
        const isAdmin = wx.getStorageSync('isAdmin');
        const adminInfo = wx.getStorageSync('adminInfo');
        
        if (isAdmin && adminInfo) {
            // 如果有登录信息，恢复登录状态
            const app = getApp();
            app.globalData.isAdmin = true;
            app.globalData.adminInfo = adminInfo;
            
            this.setData({
                isAdmin: true,
                adminInfo: adminInfo
            });
            
            // 加载药材列表
            this.loadMaterialList();
        } else {
            // 如果没有登录信息，检查管理员状态
            this.checkAdminStatus();
        }
    },

    onShow() {
        // 只有在已登录状态才加载药材列表
        if (this.data.isAdmin && this.data.adminInfo) {
            this.loadMaterialList();
        }
    },

    // 显示授权弹窗
    showAuthModal() {
        this.setData({
            showAuthModal: true
        });
    },

    // 隐藏授权弹窗
    hideAuthModal() {
        this.setData({
            showAuthModal: false
        });
    },
    handleAuthClick() {
      if (!this.data.isAgreed) {
        wx.showToast({
          title: '请先同意用户协议和隐私政策',
          icon: 'none',
          duration: 2000
        });
        return;
      }
    },
    handleAgreementChange(e) {
      this.setData({
        isAgreed: e.detail.value.length > 0
      });
    },
    goToUserAgreement() {
      wx.navigateTo({
        url: '/pages/agreement/userAgreement/userAgreement'
      });
    },
  
    /**
     * 跳转到隐私政策
     */
    goToPrivacyPolicy() {
      wx.navigateTo({
        url: '/pages/agreement/privacyPolicy/privacyPolicy'
      });
    },
    // 获取手机号并登录
    getPhoneNumber(e) {
        const that = this;
        const encryptedData = e.detail.encryptedData;
        const iv = e.detail.iv;
        
        // 隐藏授权弹窗
        this.hideAuthModal();

        // 检查会话状态
        wx.checkSession({
            success() {
                // session_key 未过期
                that.processLogin(that.data.code, encryptedData, iv);
            },
            fail() {
                // session_key 已失效，重新登录
                wx.login({
                    success: (res) => {
                        that.setData({
                            code: res.code
                        });
                        console.log("重新获取的code为：", res.code);
                        that.processLogin(res.code, encryptedData, iv);
                    }
                });
            }
        });
    },

    // 处理登录请求
    processLogin(code, encryptedData, iv) {
        const that = this;
        wx.showLoading({
            title: '登录中...',
            mask: true
        });
        
        wx.request({
            url: baseUrl + '/login/getInfoByTelephone',
            method: 'GET',
            data: {
                code: code,
                encryptedData: encryptedData,
                iv: iv
            },
            success: (res) => {
                console.log("登录请求响应：", res);
                wx.hideLoading();
                
                if (res.data.status === "SUCCESS") {
                    // 保存管理员信息到全局
                    const app = getApp();
                    app.globalData.isAdmin = true;
                    app.globalData.adminInfo = res.data.data;
                    console.log("管理员信息为：",res.data.data);
                    
                    // 处理头像路径，拼接baseUrl
                    let avatarUrl = res.data.data.image;
                    console.log("原始头像路径:", avatarUrl);

                    if (avatarUrl) {
                         // 确保路径以 '/' 分隔，避免重复的 '//'
                         const separator = baseUrl.endsWith('/') || avatarUrl.startsWith('/') ? '' : '/';
                         const fullAvatarUrl = baseUrl + separator + avatarUrl;
                         console.log("拼接后的头像URL:", fullAvatarUrl);

                         const updatedAdminInfo = { ...res.data.data, image: fullAvatarUrl };

                         // 保存登录状态到本地存储
                         wx.setStorageSync('isAdmin', true);
                         wx.setStorageSync('adminInfo', updatedAdminInfo);

                         that.setData({
                             isAdmin: true,
                             adminInfo: updatedAdminInfo,
                             tempNickname: updatedAdminInfo.name // 初始化临时昵称
                         });
                    } else {
                         // 如果没有头像路径，也更新状态
                         const updatedAdminInfo = { ...res.data.data, image: '/path/to/default/avatar.png' }; // 使用默认头像
                         wx.setStorageSync('isAdmin', true);
                         wx.setStorageSync('adminInfo', updatedAdminInfo);

                         that.setData({
                             isAdmin: true,
                             adminInfo: updatedAdminInfo,
                             tempNickname: updatedAdminInfo.name
                         });
                         console.log("未获取到头像路径，使用默认头像:", updatedAdminInfo.image);
                    }

                    that.loadMaterialList();
                    wx.showToast({
                        title: '登录成功',
                        icon: 'success'
                    });
                } else {
                    // 登录失败，显示具体错误信息
                    wx.showModal({
                        title: '登录失败',
                        content: res.data.message || '登录失败，请重试',
                        showCancel: false,
                        success: () => {
                            // 登录失败后，重新获取code
                            wx.login({
                                success: (loginRes) => {
                                    that.setData({
                                        code: loginRes.code
                                    });
                                }
                            });
                        }
                    });
                }
            },
            fail: (error) => {
                wx.hideLoading();
                wx.showModal({
                    title: '网络错误',
                    content: '请检查网络连接后重试',
                    showCancel: false
                });
                console.error('登录请求失败：', error);
            }
        });
    },

    handleUnauthorized() {
        wx.showToast({
            title: '请先登录',
            icon: 'none',
            duration: 2000
        });
    },
    
    // 检查管理员状态
    checkAdminStatus() {
        if(this.data.isAdmin === true){
            this.loadMaterialList();
        }
    },
    
    // 切换基本信息显示
    toggleBaseInfo() {
        this.setData({
            showBaseInfo: !this.data.showBaseInfo
        });
    },
    
    // 切换药材列表显示
    toggleMaterialList() {
        this.setData({
            showMaterialList: !this.data.showMaterialList
        });
    },
    
    // 加载药材列表
    loadMaterialList() {
        // 添加判断，确保adminInfo不为null
        if (!this.data.adminInfo) {
            return; // 如果adminInfo为null，直接返回不执行后续代码
        }
        
        const adminId = this.data.adminInfo.id;
        wx.request({
            url: baseUrl+`/base/mmListByBaseInfoId/${adminId}`,
            method: 'GET',
            success: (res) => {
              console.log(res)
                if (res.data.status === 'SUCCESS') {
                    console.log("药材列表为：", res.data);
                    // 确保每个item都有id属性
                    const processedList = (res.data.data || []).map(item => ({
                        ...item,
                        id: item.medMaterialId || item.id // 确保id字段存在
                    }));
                    this.setData({
                        materialList: processedList
                    });
                }
            }
        });
    },
    
    // 跳转到药材详情
    goToMaterialDetail: function(e) {
        console.log("跳转药材详情触发",e)
        const  id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/admin/medical-detail/medical-detail?id=${id}&from=profile`
        });
    },
      // 跳转我的发布页面
       goToIssue: function() {
        wx.navigateTo({
            url: '/pages/admin/issue-need-view/issue-need-view',
            success: function() {
                console.log('跳转成功');
            },
            fail: function(error) {
                console.error('跳转失败：', error);
                wx.showToast({
                    title: '页面跳转失败',
                    icon: 'none',
                    duration: 2000
                });
            }
        });
    },
    goToIssueGoods(){
      wx.navigateTo({
        url: '/pages/admin/requirement-add/requirement-add',
      });
    },
    
    // 处理未授权编辑
    handleUnauthorizedEdit() {
        wx.showModal({
            title: '提示',
            content: '若想修改信息请联系管理员',
            showCancel: false,
            confirmText: '我知道了'
        });
    },
    
    // 退出登录
    logout() {
        wx.showModal({
            title: '提示',
            content: '确定要退出登录吗？',
            success: (res) => {
                if (res.confirm) {
                    // 清除本地存储
                    wx.removeStorageSync('isAdmin');
                    wx.removeStorageSync('adminInfo');
                    
                    // 清除全局状态
                    const app = getApp();
                    app.globalData.isAdmin = false;
                    app.globalData.adminInfo = null;
                    
                    // 更新页面状态
                    this.setData({
                        isAdmin: false,
                        adminInfo: null,
                        materialList: [],
                        showBaseInfo: false,
                        showMaterialList: false
                    });
                    
                    // 重新获取登录code
                    wx.login({
                        success: (res) => {
                            this.setData({
                                code: res.code
                            });
                        }
                    });
                    
                    wx.showToast({
                        title: '已退出登录',
                        icon: 'success'
                    });
                }
            }
        });
    },

    // 选择头像
    chooseAvatar() {
        const that = this;
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sourceType: ['album', 'camera'],
            success: (res) => {
                const tempFilePath = res.tempFiles[0].tempFilePath;
                // 预展示新选择的头像
                that.setData({
                    'adminInfo.image': tempFilePath
                });
                // 调用上传头像接口（这里需要您提供实际的上传接口URL和逻辑）
                that.uploadAvatar(tempFilePath);
            }
        });
    },

    // 上传头像（这是一个示例函数，您需要根据后端接口实现）
    uploadAvatar(filePath) {
        console.log('开始上传头像，文件路径:', filePath);
        console.log('当前用户ID:', this.data.adminInfo.id);
        
        wx.showLoading({
            title: '上传中...',
            mask: true
        });

        wx.uploadFile({
            url: baseUrl + '/base/upload/avatar',
            filePath: filePath,
            name: 'avatar',
            formData: {
                'userId': this.data.adminInfo.id
            },
            success: (res) => {
                console.log('头像上传原始响应:', res);
                wx.hideLoading();
                
                try {
                    // 检查响应状态码
                    if (res.statusCode !== 200) {
                        throw new Error(`服务器响应错误: ${res.statusCode}`);
                    }

                    // 尝试解析响应数据
                    let data;
                    try {
                        data = JSON.parse(res.data);
                        console.log('解析后的响应数据:', data);
                    } catch (parseError) {
                        console.error('响应数据解析失败:', parseError);
                        console.log('原始响应数据:', res.data);
                        throw new Error('服务器响应格式错误');
                    }

                    if (data.status === 'SUCCESS') {
                        // 处理头像路径，确保正确拼接baseUrl
                        let avatarUrl = data.data;
                        console.log('服务器返回的头像路径:', avatarUrl);

                        if (!avatarUrl) {
                            throw new Error('服务器未返回头像路径');
                        }

                        // 确保路径以 '/' 分隔，避免重复的 '//'
                        const separator = baseUrl.endsWith('/') || avatarUrl.startsWith('/') ? '' : '/';
                        const fullAvatarUrl = baseUrl + separator + avatarUrl;
                        console.log("最终拼接的头像URL:", fullAvatarUrl);

                        // 更新adminInfo中的头像URL
                        this.setData({
                            'adminInfo.image': fullAvatarUrl
                        });
                        
                        // 更新本地存储的adminInfo
                        const updatedAdminInfo = { ...this.data.adminInfo, image: fullAvatarUrl };
                        wx.setStorageSync('adminInfo', updatedAdminInfo);
                        
                        wx.showToast({
                            title: '头像更新成功',
                            icon: 'success',
                            duration: 2000
                        });
                    } else {
                        throw new Error(data.message || '服务器处理失败');
                    }
                } catch (e) {
                    console.error('头像上传处理失败:', e);
                    console.error('错误详情:', {
                        message: e.message,
                        stack: e.stack
                    });
                    
                    wx.showToast({
                        title: e.message || '头像更新失败',
                        icon: 'none',
                        duration: 3000
                    });

                    // 恢复之前的头像
                    const originalImage = this.data.adminInfo.image;
                    console.log('恢复原始头像:', originalImage);
                    this.setData({
                        'adminInfo.image': originalImage
                    });
                }
            },
            fail: (error) => {
                console.error('头像上传请求失败:', error);
                wx.hideLoading();
                
                wx.showToast({
                    title: '网络请求失败，请检查网络连接',
                    icon: 'none',
                    duration: 3000
                });

                // 恢复之前的头像
                const originalImage = this.data.adminInfo.image;
                console.log('恢复原始头像:', originalImage);
                this.setData({
                    'adminInfo.image': originalImage
                });
            }
        });
    },

    // 切换编辑昵称状态
    toggleEditNickname() {
        this.setData({
            isEditingNickname: !this.data.isEditingNickname,
            tempNickname: this.data.adminInfo.name // 进入编辑状态时，将当前昵称赋值给临时昵称
        });
    },

    // 昵称输入事件
    onNicknameInput(e) {
        this.setData({
            tempNickname: e.detail.value
        });
    },

    // 保存昵称
    saveNickname() {
        const newNickname = this.data.tempNickname.trim();
        if (!newNickname) {
            wx.showToast({
                title: '昵称不能为空',
                icon: 'none'
            });
            return;
        }

        if (newNickname === this.data.adminInfo.name) {
            this.setData({
                isEditingNickname: false
            });
            return;
        }

        wx.showLoading({ title: '保存中...' });

        // 构建请求URL，将userId作为查询参数
        const url = `${baseUrl}/base/upload/nickname?userId=${this.data.adminInfo.id}`;
        
        wx.request({
            url: url,
            method: 'POST',
            data: {
                'newName': newNickname
            },
            header: {
                'content-type': 'application/x-www-form-urlencoded'
            },
            success: (res) => {
                console.log('修改昵称响应:', res);
                wx.hideLoading();

                if (res.data.status === 'SUCCESS') {
                    // 更新adminInfo中的昵称
                    const updatedAdminInfo = { ...this.data.adminInfo, name: newNickname };
                    this.setData({
                        adminInfo: updatedAdminInfo,
                        isEditingNickname: false
                    });
                    // 更新本地存储的adminInfo
                    wx.setStorageSync('adminInfo', updatedAdminInfo);
                    wx.showToast({
                        title: '昵称修改成功',
                        icon: 'success',
                        duration: 2000
                    });
                } else {
                    wx.showToast({
                        title: res.data.message || '昵称修改失败',
                        icon: 'none',
                        duration: 3000
                    });
                }
            },
            fail: (error) => {
                console.error('修改昵称请求失败:', error);
                wx.hideLoading();
                wx.showToast({
                    title: '网络请求失败，请重试',
                    icon: 'none',
                    duration: 3000
                });
            }
        });
    },

    // 分享给好友
    onShareAppMessage: function () {
        return {
            title: '清幽高雅',
            path: '/pages/user/profile/profile',
            imageUrl: '/images/share-default.png'
        }
    },

    // 分享到朋友圈
    onShareTimeline: function () {
        return {
            title: '清幽高雅',
            query: '',
            imageUrl: '/images/share-default.png'
        }
    },
});